/** A calendar date exactly as Postgres stores it: 'YYYY-MM-DD'. */
export type CalendarDate = string;
/** A time of day as Postgres stores it: 'HH:MM:SS' (or 'HH:MM'). */
export type TimeOfDay = string;

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

export const APPOINTMENT_STATUSES: AppointmentStatus[] = ['pending', 'confirmed', 'completed', 'cancelled'];

export interface Service {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price: number;
  is_active: boolean;
  created_at: string;
}

export interface Appointment {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  service_id: string;
  appointment_date: CalendarDate;
  start_time: TimeOfDay;
  end_time: TimeOfDay;
  status: AppointmentStatus;
  notes: string | null;
  created_at: string;
}

export interface BusinessHours {
  id: string;
  weekday: number; // 0 = Sunday ... 6 = Saturday
  is_open: boolean;
  start_time: TimeOfDay;
  end_time: TimeOfDay;
}

export interface BlockedDate {
  id: string;
  blocked_date: CalendarDate;
  reason: string | null;
  created_at: string;
}

export interface ClinicSettings {
  id: string;
  clinic_name: string;
  clinic_email: string | null;
  clinic_phone: string | null;
  clinic_address: string | null;
  slot_interval_minutes: number;
  booking_notice_hours: number;
  time_zone: string | null;
  created_at: string;
}

/** One row returned by the get_booked_slots database function. */
export interface BusyTime {
  appointment_date: CalendarDate;
  start_time: TimeOfDay;
  end_time: TimeOfDay;
}

/** A bookable time. start and end are wall-clock times in the clinic's time zone. */
export interface Slot {
  start: Date;
  end: Date;
  label: string;
}
