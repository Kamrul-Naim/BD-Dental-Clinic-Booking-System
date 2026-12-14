import { db } from '../lib/supabase';
import { isOverlap, messageOf } from '../lib/errors';
import type { Appointment, AppointmentStatus } from '../lib/types';

export const OVERLAP_MESSAGE = 'This time overlaps another booking.';

type Result = { ok: true; row: Appointment } | { ok: false; message: string };

async function save(id: string, patch: Partial<Appointment>): Promise<Result> {
  try {
    const { data, error } = await db().from('appointments').update(patch).eq('id', id).select('*').maybeSingle();
    if (error) return { ok: false, message: isOverlap(error) ? OVERLAP_MESSAGE : messageOf(error) };
    if (!data) return { ok: false, message: 'That booking couldn’t be saved. Reload the page and try again.' };
    return { ok: true, row: data as Appointment };
  } catch (error) {
    return { ok: false, message: messageOf(error) };
  }
}

export function updateStatus(id: string, status: AppointmentStatus) {
  return save(id, { status });
}

/** end_time is recalculated by the database from the service length. */
export function updateTime(id: string, appointment_date: string, start_time: string, end_time: string) {
  return save(id, { appointment_date, start_time, end_time });
}

/** Upcoming first (soonest at the top), then past (most recent first). */
export function sortForDashboard(list: Appointment[], today: string): Appointment[] {
  const key = (a: Appointment) => `${a.appointment_date} ${a.start_time}`;
  const upcoming = list.filter((a) => a.appointment_date >= today).sort((a, b) => key(a).localeCompare(key(b)));
  const past = list.filter((a) => a.appointment_date < today).sort((a, b) => key(b).localeCompare(key(a)));
  return [...upcoming, ...past];
}
