import type { BlockedDate, BusinessHours, BusyTime, CalendarDate, Slot } from './types';
import { formatWallTime, isValidDate, timeToMinutes, wallClock, weekdayOf } from './time';

export type DayStatus = 'open' | 'closed' | 'blocked' | 'full';

export interface DayAvailability {
  date: CalendarDate;
  status: DayStatus;
  slots: Slot[];
  reason?: string | null;
}

interface Input {
  dates: CalendarDate[];
  hours: BusinessHours[];
  blocked: BlockedDate[];
  busy: BusyTime[];
  durationMinutes: number;
  intervalMinutes: number;
  noticeHours: number;
  /** The clinic's current wall-clock time (see nowInTimeZone). */
  now: Date;
}

function toWall(date: CalendarDate, time: string): Date | null {
  const minutes = timeToMinutes(time);
  if (minutes === null) return null;
  return wallClock(date, minutes);
}

/**
 * Builds bookable times for each date from opening hours, the service length,
 * the slot interval, the booking notice, blocked dates and busy times.
 * Overlap rule: new_start < existing_end AND new_end > existing_start.
 */
export function buildAvailability(input: Input): DayAvailability[] {
  const { dates, hours, blocked, busy, durationMinutes, now } = input;
  const interval = Math.max(5, Math.round(input.intervalMinutes) || 30);
  const duration = Math.max(5, Math.round(durationMinutes) || 30);
  const earliest = now.getTime() + Math.max(0, input.noticeHours) * 3_600_000;

  const blockedByDate = new Map(blocked.map((b) => [b.blocked_date, b]));
  const hoursByDay = new Map(hours.map((h) => [h.weekday, h]));

  const busyByDate = new Map<CalendarDate, { start: number; end: number }[]>();
  for (const b of busy) {
    const start = toWall(b.appointment_date, b.start_time);
    const end = toWall(b.appointment_date, b.end_time);
    if (!isValidDate(start) || !isValidDate(end)) continue;
    const list = busyByDate.get(b.appointment_date) ?? [];
    list.push({ start: start.getTime(), end: end.getTime() });
    busyByDate.set(b.appointment_date, list);
  }

  return dates.map((date) => {
    const block = blockedByDate.get(date);
    if (block) return { date, status: 'blocked', slots: [], reason: block.reason };

    const day = hoursByDay.get(weekdayOf(date));
    const open = day ? timeToMinutes(day.start_time) : null;
    const close = day ? timeToMinutes(day.end_time) : null;
    if (!day || !day.is_open || open === null || close === null || close <= open) {
      return { date, status: 'closed', slots: [] };
    }

    const taken = busyByDate.get(date) ?? [];
    const slots: Slot[] = [];
    for (let m = open; m + duration <= close; m += interval) {
      const start = wallClock(date, m);
      if (!isValidDate(start)) continue;
      const end = new Date(start.getTime() + duration * 60_000);
      if (start.getTime() < earliest) continue;
      const s = start.getTime();
      const e = end.getTime();
      if (taken.some((t) => s < t.end && e > t.start)) continue;
      slots.push({ start, end, label: formatWallTime(start) });
    }
    return { date, status: slots.length ? 'open' : 'full', slots };
  });
}
