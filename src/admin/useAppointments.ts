import { useCallback, useEffect, useState } from 'react';
import { db } from '../lib/supabase';
import { messageOf } from '../lib/errors';
import type { Appointment } from '../lib/types';

export function useAppointments() {
  const [list, setList] = useState<Appointment[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setStatus('loading');
      try {
        const { data, error: err } = await db()
          .from('appointments')
          .select('*')
          .order('appointment_date', { ascending: true })
          .order('start_time', { ascending: true })
          .limit(2000);
        if (cancelled) return;
        if (err) {
          setError(messageOf(err));
          setStatus('error');
        } else {
          setList((data ?? []) as Appointment[]);
          setStatus('ready');
        }
      } catch (e) {
        if (!cancelled) {
          setError(messageOf(e));
          setStatus('error');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const replace = useCallback((row: Appointment) => setList((l) => l.map((a) => (a.id === row.id ? row : a))), []);

  return { list, status, error, reload, replace };
}
