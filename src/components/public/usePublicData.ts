import { useCallback, useEffect, useState } from 'react';
import { db } from '../../lib/supabase';
import { isMissingTable, messageOf } from '../../lib/errors';
import { addDays, todayIn } from '../../lib/time';
import type { BlockedDate, BusinessHours, ClinicSettings, Service } from '../../lib/types';

export interface PublicData {
  services: Service[];
  hours: BusinessHours[];
  blocked: BlockedDate[];
  settings: ClinicSettings | null;
  /** The settings row exists but has no time_zone column: an older database. */
  timeZoneColumnMissing: boolean;
}

export type PublicState =
  | { status: 'loading' }
  | { status: 'ready'; data: PublicData }
  | { status: 'not-set-up' }
  | { status: 'error'; message: string };

export function usePublicData() {
  const [state, setState] = useState<PublicState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setState({ status: 'loading' });
      const client = db();
      // A day of margin either side: the clinic's "today" is worked out once settings load.
      const from = addDays(todayIn(null), -2);
      const [services, hours, blocked, settings] = await Promise.all([
        client
          .from('services')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: true })
          .order('price', { ascending: true })
          .order('name', { ascending: true }),
        client.from('business_hours').select('*').order('weekday', { ascending: true }),
        client.from('blocked_dates').select('*').gte('blocked_date', from).order('blocked_date', { ascending: true }),
        client.from('clinic_settings').select('*').order('created_at', { ascending: true }).limit(1),
      ]);
      if (cancelled) return;

      const errors = [services.error, hours.error, blocked.error, settings.error].filter(Boolean);
      if (errors.some((e) => isMissingTable(e))) {
        setState({ status: 'not-set-up' });
        return;
      }
      if (errors.length) {
        setState({ status: 'error', message: messageOf(errors[0]) });
        return;
      }

      const settingsRow = ((settings.data ?? [])[0] ?? null) as ClinicSettings | null;
      setState({
        status: 'ready',
        data: {
          services: ((services.data ?? []) as Service[]).map((s) => ({ ...s, price: Number(s.price) })),
          hours: (hours.data ?? []) as BusinessHours[],
          blocked: (blocked.data ?? []) as BlockedDate[],
          settings: settingsRow,
          timeZoneColumnMissing: !!settingsRow && !('time_zone' in settingsRow),
        },
      });
    })().catch((error: unknown) => {
      if (!cancelled) setState({ status: 'error', message: messageOf(error) });
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, retry };
}
