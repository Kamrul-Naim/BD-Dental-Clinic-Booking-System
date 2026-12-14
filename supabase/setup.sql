-- =====================================================================
-- Dental clinic booking: FULL SETUP SQL
-- Run this ONCE on a NEW Supabase project (SQL Editor -> New query -> Run).
-- It creates the tables, security rules, booking checks and sample rows.
-- It cannot update tables that already exist: for an older database use
-- supabase/update-existing.sql instead.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

create table public.services (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (length(btrim(name)) between 1 and 120),
  description      text check (description is null or length(description) <= 600),
  duration_minutes integer not null check (duration_minutes between 5 and 480),
  price            numeric(10, 2) not null default 0 check (price >= 0),
  is_active        boolean not null default true,
  created_at       timestamptz not null default now()
);

create table public.appointments (
  id               uuid primary key default gen_random_uuid(),
  full_name        text not null check (length(btrim(full_name)) between 2 and 120),
  email            text not null check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  phone            text not null check (length(btrim(phone)) between 6 and 30),
  service_id       uuid not null references public.services (id),
  appointment_date date not null,
  start_time       time not null,
  end_time         time not null,
  status           text not null default 'pending'
                   check (status in ('pending', 'confirmed', 'cancelled', 'completed')),
  notes            text check (notes is null or length(notes) <= 1000),
  created_at       timestamptz not null default now(),
  constraint appointments_time_order check (end_time > start_time),
  -- Two active bookings can never overlap. Cancelled bookings never block a time.
  -- A clash raises error code 23P01, which the website turns into a clear message.
  constraint appointments_no_overlap exclude using gist (
    tsrange(appointment_date + start_time, appointment_date + end_time, '[)') with &&
  ) where (status <> 'cancelled')
);

create index appointments_date_idx on public.appointments (appointment_date, start_time);

create table public.business_hours (
  id         uuid primary key default gen_random_uuid(),
  weekday    smallint not null unique check (weekday between 0 and 6), -- 0 = Sunday ... 6 = Saturday
  is_open    boolean not null default false,
  start_time time not null default '09:00',
  end_time   time not null default '17:00',
  constraint business_hours_order check (end_time > start_time)
);

create table public.blocked_dates (
  id           uuid primary key default gen_random_uuid(),
  blocked_date date not null unique,
  reason       text check (reason is null or length(reason) <= 200),
  created_at   timestamptz not null default now()
);

create table public.clinic_settings (
  id                    uuid primary key default gen_random_uuid(),
  clinic_name           text not null check (length(btrim(clinic_name)) between 1 and 120),
  clinic_email          text,
  clinic_phone          text,
  clinic_address        text,
  slot_interval_minutes integer not null default 30 check (slot_interval_minutes between 5 and 240),
  booking_notice_hours  integer not null default 2 check (booking_notice_hours between 0 and 720),
  time_zone             text,
  created_at            timestamptz not null default now()
);
-- Only one settings row.
create unique index clinic_settings_single_row on public.clinic_settings ((true));

create table public.admin_users (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------

-- Admin access is decided only by admin_users.user_id = the signed-in user's id.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

-- The time zone must be a real IANA name (for example Asia/Dhaka).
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
  new.clinic_name := btrim(new.clinic_name);
  return new;
end;
$$;

create trigger clinic_settings_check
  before insert or update on public.clinic_settings
  for each row execute function public.check_clinic_settings();

-- Every booking request is checked here, whatever the website sends.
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
    -- The clinic can move a booking; end_time always follows the service length.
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

  -- INSERT: a new request is always pending until the clinic confirms it.
  new.status     := 'pending';
  new.created_at := now();
  new.full_name  := btrim(new.full_name);
  new.email      := btrim(new.email);
  new.phone      := btrim(new.phone);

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

  -- Booking notice is measured in the clinic's own time zone.
  v_now := now() at time zone v_settings.time_zone;
  if (new.appointment_date + new.start_time)
     < v_now + make_interval(hours => v_settings.booking_notice_hours) then
    raise exception 'That time is too soon to book online. Please choose a later time or call the clinic.';
  end if;
  if new.appointment_date > (v_now::date + 365) then
    raise exception 'Please choose a date within the next year.';
  end if;

  return new;
end;
$$;

create trigger appointments_prepare
  before insert or update on public.appointments
  for each row execute function public.prepare_appointment();

-- Busy times for the public booking page. Returns only date and times:
-- never names, emails or phone numbers. Cancelled bookings are left out.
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

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------

alter table public.services        enable row level security;
alter table public.appointments    enable row level security;
alter table public.business_hours  enable row level security;
alter table public.blocked_dates   enable row level security;
alter table public.clinic_settings enable row level security;
alter table public.admin_users     enable row level security;

-- services: visitors see active services; admins see and edit all.
create policy "Read active services" on public.services
  for select to anon, authenticated using (is_active or public.is_admin());
create policy "Admins add services" on public.services
  for insert to authenticated with check (public.is_admin());
create policy "Admins edit services" on public.services
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- appointments: anyone may send a request; only admins read and update.
-- There is deliberately no public SELECT policy and no DELETE policy.
create policy "Anyone can request an appointment" on public.appointments
  for insert to anon, authenticated with check (true);
create policy "Admins read appointments" on public.appointments
  for select to authenticated using (public.is_admin());
create policy "Admins update appointments" on public.appointments
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
revoke delete on public.appointments from anon, authenticated;

-- business_hours
create policy "Read business hours" on public.business_hours
  for select to anon, authenticated using (true);
create policy "Admins add business hours" on public.business_hours
  for insert to authenticated with check (public.is_admin());
create policy "Admins edit business hours" on public.business_hours
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- blocked_dates
create policy "Read blocked dates" on public.blocked_dates
  for select to anon, authenticated using (true);
create policy "Admins add blocked dates" on public.blocked_dates
  for insert to authenticated with check (public.is_admin());
create policy "Admins remove blocked dates" on public.blocked_dates
  for delete to authenticated using (public.is_admin());

-- clinic_settings
create policy "Read clinic settings" on public.clinic_settings
  for select to anon, authenticated using (true);
create policy "Admins add clinic settings" on public.clinic_settings
  for insert to authenticated with check (public.is_admin());
create policy "Admins edit clinic settings" on public.clinic_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- admin_users: a signed-in user can only see their own row. Rows are added in the SQL Editor.
create policy "Users see their own admin row" on public.admin_users
  for select to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- Sample rows: edit all of these in the dashboard.
-- ---------------------------------------------------------------------

insert into public.clinic_settings
  (clinic_name, clinic_email, clinic_phone, clinic_address,
   slot_interval_minutes, booking_notice_hours, time_zone)
values
  ('Smile Care Dental Clinic', 'appointments@clinic.example', '+880 00 0000 0000',
   'Your street, Dhanmondi, Dhaka', 30, 2, 'America/New_York');

-- Saturday to Thursday 10:00-18:00, Friday closed. 0 = Sunday ... 6 = Saturday.
insert into public.business_hours (weekday, is_open, start_time, end_time) values
  (0, true,  '10:00', '18:00'),
  (1, true,  '10:00', '18:00'),
  (2, true,  '10:00', '18:00'),
  (3, true,  '10:00', '18:00'),
  (4, true,  '10:00', '18:00'),
  (5, false, '10:00', '18:00'),
  (6, true,  '10:00', '18:00');

-- created_at sets the order on the website: routine visits first.
insert into public.services (name, description, duration_minutes, price, is_active, created_at) values
  ('Dental checkup', 'A full look at your teeth and gums, with a plain-language explanation of what we see and what, if anything, needs care.', 30, 1500, true, now() - interval '6 minutes'),
  ('Teeth cleaning', 'Scaling and polishing to remove plaque and tartar, plus simple tips for brushing and flossing at home.', 45, 2500, true, now() - interval '5 minutes'),
  ('Tooth filling', 'Repairing a tooth with a tooth-coloured filling. We numb the area first and check in with you as we go.', 60, 3500, true, now() - interval '4 minutes'),
  ('Teeth whitening', 'In-clinic whitening after a short check that it suits your teeth. Results vary from person to person.', 60, 12000, true, now() - interval '3 minutes'),
  ('Emergency consultation', 'For sudden tooth pain, a broken tooth or swelling. We assess the problem and relieve discomfort first.', 30, 2000, true, now() - interval '2 minutes'),
  ('Cosmetic consultation', 'A conversation about the look of your smile, your options and their costs, with no obligation to start treatment.', 30, 1000, true, now() - interval '1 minute');

-- ---------------------------------------------------------------------
-- Make yourself an admin (run separately, after creating your login in
-- Authentication -> Users -> Add user). Replace the id with your user's id:
--
--   insert into public.admin_users (user_id) values ('00000000-0000-0000-0000-000000000000');
-- ---------------------------------------------------------------------
