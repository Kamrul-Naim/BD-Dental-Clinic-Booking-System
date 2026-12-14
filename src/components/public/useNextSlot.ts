import { useEffect, useState } from 'react';
import { db } from '../../lib/supabase';
import { buildAvailability } from '../../lib/availability';
import { addDays, isValidTimeZone, nowInTimeZone, timeOfDayOf, todayIn } from '../../lib/time';
import type { BusyTime, CalendarDate, Service, Slot } from '../../lib/types';
import type { PublicState } from './usePublicData';

export interface NextSlot {
  service: Service;
  date: CalendarDate;
  slot: Slot;
  startKey: string;
}

export type NextSlotState =
  | { status: 'loading' }
  | { status: 'ready'; next: NextSlot | null }
  | { status: 'unavailable' };

const LOOK_AHEAD_DAYS = 21;

/**
 * The first free time for the first listed (routine) treatment, for the hero card.
 * Busy times come only from get_booked_slots, like the booking form.
 */
export function useNextSlot(state: PublicState): NextSlotState {
  const [result, setResult] = useState<NextSlotState>({ status: 'loading' });

  const data = state.status === 'ready' ? state.data : null;
  const settings = data?.settings ?? null;
  const tz = settings?.time_zone;
  const service = data?.services[0] ?? null;

  useEffect(() => {
    if (state.status === 'loading') {
      setResult({ status: 'loading' });
      return;
    }
    if (!data || !settings || !service || !isValidTimeZone(tz)) {
      setResult({ status: 'unavailable' });
      return;
    }
    let cancelled = false;
    (async () => {
      const today = todayIn(tz);
      const dates = Array.from({ length: LOOK_AHEAD_DAYS }, (_, i) => addDays(today, i));
      const { data: rows, error } = await db().rpc('get_booked_slots', {
        p_from: dates[0],
        p_to: dates[dates.length - 1],
      });
      if (cancelled) return;
      if (error) {
        setResult({ status: 'unavailable' });
        return;
      }
      const days = buildAvailability({
        dates,
        hours: data.hours,
        blocked: data.blocked,
        busy: (rows ?? []) as BusyTime[],
        durationMinutes: service.duration_minutes,
        intervalMinutes: settings.slot_interval_minutes,
        noticeHours: settings.booking_notice_hours,
        now: nowInTimeZone(tz),
      });
      const day = days.find((d) => d.status === 'open' && d.slots.length);
      const slot = day?.slots[0];
      setResult({
        status: 'ready',
        next: day && slot ? { service, date: day.date, slot, startKey: timeOfDayOf(slot.start) } : null,
      });
    })().catch(() => {
      if (!cancelled) setResult({ status: 'unavailable' });
    });
    return () => {
      cancelled = true;
    };
  }, [state.status, data, settings, service, tz]);

  return result;
}
