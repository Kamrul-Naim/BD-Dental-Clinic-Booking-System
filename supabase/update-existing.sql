-- =====================================================================
-- Dental clinic booking: UPDATE AN EXISTING DATABASE
-- For a database set up with an earlier version of the guide.
-- Don't run setup.sql again on it: that script only creates new tables.
--
-- This script is safe to run more than once. It:
--   1. adds clinic_settings.time_zone if it's missing,
--   2. adds the get_booked_slots function the booking page needs,
--   3. adds the database checks for new booking requests,
--   4. adds the "no overlapping bookings" rule (error 23P01).
-- It does NOT change any Row Level Security policy or table permission.
-- Afterwards, choose your time zone in the dashboard: Settings -> Time zone.
-- =====================================================================

alter table public.clinic_settings add column if not exists time_zone text;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

create or replace function public.check_clinic_settings()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.time_zone is not null
     and not exists (select 1 from pg_timezone_names where name = new.time_zone) then
    raise exception 'That time zone isn''t recognised. Choose one from the list.';
  end if;
  return new;
end;
$$;

drop trigger if exists clinic_settings_check on public.clinic_settings;
create trigger clinic_settings_check
  before insert or update on public.clinic_settings
  for each row execute function public.check_clinic_settings();

create or replace function public.prepare_appointment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_service  public.services%rowtype;
  v_settings public.clinic_settings%rowtype;
  v_hours    public.business_hours%rowtype;
  v_now      timestamp;
begin
  if tg_op = 'UPDATE' then
    if new.appointment_date is distinct from old.appointment_date
       or new.start_time is distinct from old.start_time
       or new.service_id is distinct from old.service_id then
      select * into v_service from public.services where id = new.service_id;
      if not found then
        raise exception 'That service no longer exists.';
      end if;
      new.end_time := new.start_time + make_interval(mins => v_service.duration_minutes);
      if new.end_time <= new.start_time then
        raise exception 'This booking would run past midnight. Choose an earlier time.';
      end if;
    else
      new.end_time := old.end_time;
    end if;
    new.created_at := old.created_at;
    return new;
  end if;

  new.status     := 'pending';
  new.created_at := now();

  select * into v_settings from public.clinic_settings limit 1;
  if not found or v_settings.time_zone is null
     or not exists (select 1 from pg_timezone_names where name = v_settings.time_zone) then
    raise exception 'Online booking isn''t set up yet. Please call the clinic to book.';
  end if;

  select * into v_service from public.services where id = new.service_id and is_active;
  if not found then
    raise exception 'This service can''t be booked online right now. Please choose another service.';
  end if;

  new.end_time := new.start_time + make_interval(mins => v_service.duration_minutes);
  if new.end_time <= new.start_time then
    raise exception 'That time runs past closing. Please choose an earlier time.';
  end if;

  if exists (select 1 from public.blocked_dates where blocked_date = new.appointment_date) then
    raise exception 'The clinic is closed on that date. Please choose another day.';
  end if;

  select * into v_hours from public.business_hours
   where weekday = extract(dow from new.appointment_date)::int;
  if not found or not v_hours.is_open then
    raise exception 'The clinic is closed on that day. Please choose another day.';
  end if;
  if new.start_time < v_hours.start_time or new.end_time > v_hours.end_time then
    raise exception 'That time is outside opening hours. Please choose another time.';
  end if;

  v_now := now() at time zone v_settings.time_zone;
  if (new.appointment_date + new.start_time)
     < v_now + make_interval(hours => v_settings.booking_notice_hours) then
    raise exception 'That time is too soon to book online. Please choose a later time or call the clinic.';
  end if;

  return new;
end;
$$;

drop trigger if exists appointments_prepare on public.appointments;
create trigger appointments_prepare
  before insert or update on public.appointments
  for each row execute function public.prepare_appointment();

create or replace function public.get_booked_slots(p_from date, p_to date)
returns table (appointment_date date, start_time time, end_time time)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  if p_from is null or p_to is null or p_to < p_from then
    raise exception 'Choose a valid date range.';
  end if;
  if p_to - p_from > 62 then
    raise exception 'Choose a range of 62 days or fewer.';
  end if;
  return query
    select a.appointment_date, a.start_time, a.end_time
      from public.appointments a
     where a.appointment_date between p_from and p_to
       and a.status <> 'cancelled'
     order by a.appointment_date, a.start_time;
end;
$$;

revoke all on function public.get_booked_slots(date, date) from public;
grant execute on function public.get_booked_slots(date, date) to anon, authenticated;

-- No overlapping active bookings. If this step fails, two active bookings
-- already overlap: cancel or move one in the dashboard, then run it again.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'appointments_no_overlap'
  ) then
    alter table public.appointments
      add constraint appointments_no_overlap exclude using gist (
        tsrange(appointment_date + start_time, appointment_date + end_time, '[)') with &&
      ) where (status <> 'cancelled');
  end if;
end;
$$;

-- Tell the API about the new function straight away.
notify pgrst, 'reload schema';
