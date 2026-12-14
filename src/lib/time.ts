/**
 * Date and time helpers.
 *
 * Rules this file keeps:
 * - A booking date is a calendar date ('YYYY-MM-DD'). It is never passed to
 *   new Date('YYYY-MM-DD') and never built with toISOString(), because both
 *   can shift the day.
 * - Clinic times are "wall-clock" values: a Date whose UTC fields hold the
 *   clinic's local date and time. They are always formatted with
 *   timeZone: 'UTC', so the visitor's own time zone can never move them.
 * - Only real, valid Date objects are ever formatted.
 */
import type { CalendarDate, TimeOfDay } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;

export function isValidDate(d: unknown): d is Date {
  return d instanceof Date && !Number.isNaN(d.getTime());
}

export function parseCalendarDate(value: string): { y: number; m: number; d: number } | null {
  const match = DATE_RE.exec(value);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null;
  return { y, m, d };
}

export function isCalendarDate(value: string): boolean {
  return parseCalendarDate(value) !== null;
}

/** Minutes since midnight for 'HH:MM' or 'HH:MM:SS', or null when invalid. */
export function timeToMinutes(value: TimeOfDay): number | null {
  const match = TIME_RE.exec(value);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return null;
  return h * 60 + m;
}

/** 'HH:MM:SS' for Postgres from minutes since midnight. */
export function minutesToTime(totalMinutes: number): TimeOfDay {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${pad(h)}:${pad(m)}:00`;
}

/** A stored time shown exactly as stored, without seconds: '09:30:00' -> '09:30'. */
export function displayTime(value: TimeOfDay | null | undefined): string {
  if (!value) return '';
  const match = TIME_RE.exec(value);
  return match ? `${match[1]}:${match[2]}` : value;
}

/** A wall-clock Date for a clinic date and minutes after midnight. */
export function wallClock(date: CalendarDate, minutes = 0): Date | null {
  const parts = parseCalendarDate(date);
  if (!parts) return null;
  return new Date(Date.UTC(parts.y, parts.m - 1, parts.d, 0, minutes));
}

/** 'YYYY-MM-DD' from a wall-clock Date (read from its UTC fields). */
export function calendarDateOf(wall: Date): CalendarDate {
  return `${wall.getUTCFullYear()}-${pad(wall.getUTCMonth() + 1)}-${pad(wall.getUTCDate())}`;
}

/** 'HH:MM:SS' from a wall-clock Date. */
export function timeOfDayOf(wall: Date): TimeOfDay {
  return `${pad(wall.getUTCHours())}:${pad(wall.getUTCMinutes())}:00`;
}

export function addDays(date: CalendarDate, days: number): CalendarDate {
  const wall = wallClock(date);
  if (!wall) return date;
  wall.setUTCDate(wall.getUTCDate() + days);
  return calendarDateOf(wall);
}

/** 0 = Sunday ... 6 = Saturday, the same numbering as business_hours.weekday. */
export function weekdayOf(date: CalendarDate): number {
  const wall = wallClock(date);
  return wall ? wall.getUTCDay() : -1;
}

/** True when the value is a real IANA time zone name the browser understands. */
export function isValidTimeZone(tz: string | null | undefined): tz is string {
  if (!tz || typeof tz !== 'string') return false;
  if (!/^[A-Za-z_]+(\/[A-Za-z0-9_+\-]+)*$/.test(tz)) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

/** The clinic's current wall-clock time, read in the clinic's own time zone. */
export function nowInTimeZone(tz: string): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? '0');
  return new Date(Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second')));
}

/** Today's calendar date in the clinic's time zone (or the device's, if none is set). */
export function todayIn(tz: string | null | undefined): CalendarDate {
  if (isValidTimeZone(tz)) return calendarDateOf(nowInTimeZone(tz));
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const LOCALE = 'en-GB';

function formatWall(wall: Date, options: Intl.DateTimeFormatOptions): string {
  if (!isValidDate(wall)) return '';
  return new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: 'UTC' }).format(wall);
}

/** 'Monday 21 December 2026' */
export function formatDateLong(date: CalendarDate): string {
  const wall = wallClock(date);
  return wall ? formatWall(wall, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : date;
}

/** 'Mon 21 Dec 2026' */
export function formatDateShort(date: CalendarDate): string {
  const wall = wallClock(date);
  return wall ? formatWall(wall, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : date;
}

/** Pieces for a day button: { weekday: 'Mon', day: '21', month: 'Dec' } */
export function dayParts(date: CalendarDate): { weekday: string; day: string; month: string } {
  const wall = wallClock(date);
  if (!wall) return { weekday: '', day: '', month: '' };
  return {
    weekday: formatWall(wall, { weekday: 'short' }),
    day: formatWall(wall, { day: 'numeric' }),
    month: formatWall(wall, { month: 'short' }),
  };
}

/** 12-hour clock, as times are read in Bangladesh: 13:30 -> '1:30 PM', 00:15 -> '12:15 AM'. */
function twelveHour(hours: number, minutes: number): string {
  const period = hours < 12 ? 'AM' : 'PM';
  const h = hours % 12 === 0 ? 12 : hours % 12;
  return `${h}:${pad(minutes)} ${period}`;
}

/** '3:30 PM' from a wall-clock Date. */
export function formatWallTime(wall: Date): string {
  return twelveHour(wall.getUTCHours(), wall.getUTCMinutes());
}

/** A stored time for reading: '15:30:00' -> '3:30 PM'. (displayTime keeps 24-hour values for time inputs.) */
export function readTime(value: TimeOfDay | null | undefined): string {
  if (!value) return '';
  const match = TIME_RE.exec(value);
  return match ? twelveHour(Number(match[1]), Number(match[2])) : value;
}

/** '9:00 AM – 5:00 PM'. */
export function readTimeRange(start: TimeOfDay | null | undefined, end: TimeOfDay | null | undefined): string {
  return `${readTime(start)} – ${readTime(end)}`;
}

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
