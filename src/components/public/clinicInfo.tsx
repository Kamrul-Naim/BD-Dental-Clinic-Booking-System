import { demoMode } from '../../config/clinic';
import { site } from '../../config/site';
import { readTimeRange, isValidTimeZone, todayIn, weekdayOf } from '../../lib/time';
import type { BusinessHours } from '../../lib/types';
import type { PublicState } from './usePublicData';

/** "Open today 09:00–17:00", "Closed today", or null when it can't be known. */
export function todayHours(state: PublicState): { open: boolean; text: string } | null {
  if (state.status !== 'ready') return null;
  const { settings, hours, blocked } = state.data;
  if (!settings || !isValidTimeZone(settings.time_zone)) return null;
  const today = todayIn(settings.time_zone);
  if (blocked.some((b) => b.blocked_date === today)) return { open: false, text: 'Closed today' };
  const row = hours.find((h) => h.weekday === weekdayOf(today));
  if (!row) return null;
  if (!row.is_open) return { open: false, text: 'Closed today' };
  return { open: true, text: `Open today ${readTimeRange(row.start_time, row.end_time)}` };
}

/** The week in display order, starting on site.weekStartsOn. */
export function orderedWeek(hours: BusinessHours[]) {
  return Array.from({ length: 7 }, (_, i) => {
    const weekday = (site.weekStartsOn + i) % 7;
    return { weekday, row: hours.find((h) => h.weekday === weekday) ?? null };
  });
}

/** Fills {phone}, {days} and {notice} in FAQ answers from the clinic's settings. */
export function fillTokens(text: string, state: PublicState): string {
  const settings = state.status === 'ready' ? state.data.settings : null;
  const phone = settings?.clinic_phone?.trim() || 'the clinic';
  const notice = settings?.booking_notice_hours ?? 2;
  return text
    .replaceAll('{phone}', phone)
    .replaceAll('{days}', String(site.bookingWindowDays))
    .replaceAll('{notice}', String(notice));
}

/** Marks placeholder content while developing. Never rendered in a production build. */
export function SampleTag() {
  if (!import.meta.env.DEV || demoMode) return null;
  return (
    <span className="sample-tag" title="Example content from src/config/clinic.ts. Hidden in the built site until you replace it.">
      Sample
    </span>
  );
}

/** Five stars, filled to the rating. */
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id={`star-${i}-${Math.round(fill * 100)}`}>
                <stop offset={`${fill * 100}%`} stopColor="currentColor" />
                <stop offset={`${fill * 100}%`} stopColor="currentColor" stopOpacity="0.25" />
              </linearGradient>
            </defs>
            <path
              d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"
              fill={`url(#star-${i}-${Math.round(fill * 100)})`}
            />
          </svg>
        );
      })}
    </span>
  );
}
