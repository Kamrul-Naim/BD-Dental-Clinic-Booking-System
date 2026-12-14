-- =====================================================================
-- Booking spam protection. Run once in Supabase: SQL Editor -> New query
-- -> paste this file -> Run. Safe to run again.
--
-- The anon key is public by design, so anyone can send booking requests
-- straight to the database without using the website. This adds one more
-- check to every new request from the public (staff are never limited):
--
--   * one email or phone number can hold at most 2 upcoming requests
--     (phones match on their last 10 digits, so 01711... and +8801711... agree),
--   * the clinic accepts at most 20 new online requests per hour,
--   * the phone number must contain at least 6 digits.
--
-- It adds no tables or columns and changes no Row Level Security policy.
-- Change the two limits below to suit the clinic, then run it again.
-- To remove it:  drop trigger if exists appointments_rate_limit on public.appointments;
-- =====================================================================

create or replace function public.limit_booking_requests()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  c_per_contact constant integer := 2;   -- upcoming requests one email or phone may hold
  c_per_hour    constant integer := 20;  -- new online requests per hour, clinic-wide
  v_phone text := regexp_replace(coalesce(new.phone, ''), '\D', '', 'g');
  v_today date;
begin
  -- Bookings that staff add from the dashboard are never limited.
  if public.is_admin() then
    return new;
  end if;

  if length(v_phone) < 6 then
    raise exception 'Please enter a phone number we can call, with at least 6 digits.';
  end if;

  -- One request is checked at a time, so a burst sent in parallel can't slip past the counts.
  perform pg_advisory_xact_lock(hashtext('public.limit_booking_requests'));

  select (now() at time zone coalesce(s.time_zone, 'UTC'))::date
    into v_today
    from public.clinic_settings s
   limit 1;
  v_today := coalesce(v_today, current_date);

  if (select count(*)
        from public.appointments a
       where a.status in ('pending', 'confirmed')
         and a.appointment_date >= v_today
         and (lower(a.email) = lower(new.email)
              or right(regexp_replace(a.phone, '\D', '', 'g'), 10) = right(v_phone, 10))) >= c_per_contact then
    raise exception 'You already have % upcoming appointment requests. Please call the clinic to change them or book another.', c_per_contact;
  end if;

  if (select count(*)
        from public.appointments a
       where a.created_at > now() - interval '1 hour') >= c_per_hour then
    raise exception 'We are receiving a lot of booking requests right now. Please try again in an hour or call the clinic.';
  end if;

  return new;
end;
$$;

-- Runs after appointments_prepare (triggers fire in name order), so the
-- email and phone are already trimmed and created_at is set.
drop trigger if exists appointments_rate_limit on public.appointments;
create trigger appointments_rate_limit
  before insert on public.appointments
  for each row execute function public.limit_booking_requests();
