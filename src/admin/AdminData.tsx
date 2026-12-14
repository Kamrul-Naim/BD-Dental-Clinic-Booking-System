import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { db } from '../lib/supabase';
import { isMissingTable, messageOf } from '../lib/errors';
import { isValidTimeZone, todayIn } from '../lib/time';
import type { ClinicSettings, Service } from '../lib/types';

interface AdminData {
  settings: ClinicSettings | null;
  services: Service[];
  loading: boolean;
  error: string | null;
  notSetUp: boolean;
  /** Today's date in the clinic's time zone. */
  today: string;
  timeZoneValid: boolean;
  reload: () => void;
  setSettings: (s: ClinicSettings) => void;
  setServices: (updater: (list: Service[]) => Service[]) => void;
}

const Ctx = createContext<AdminData | null>(null);

/** Settings and services, shared by every dashboard page. */
export function AdminDataProvider({ children }: { children: ReactNode }) {
  const [settings, setSettingsState] = useState<ClinicSettings | null>(null);
  const [services, setServicesState] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notSetUp, setNotSetUp] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [s, sv] = await Promise.all([
          db().from('clinic_settings').select('*').order('created_at', { ascending: true }).limit(1),
          db().from('services').select('*').order('created_at', { ascending: true }).order('price', { ascending: true }).order('name'),
        ]);
        if (cancelled) return;
        const err = s.error ?? sv.error;
        if (err) {
          setNotSetUp(isMissingTable(err));
          setError(messageOf(err));
        } else {
          setSettingsState(((s.data ?? [])[0] ?? null) as ClinicSettings | null);
          setServicesState(((sv.data ?? []) as Service[]).map((x) => ({ ...x, price: Number(x.price) })));
        }
      } catch (e) {
        if (!cancelled) setError(messageOf(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const setServices = useCallback((updater: (list: Service[]) => Service[]) => setServicesState(updater), []);
  const tz = settings?.time_zone ?? null;

  return (
    <Ctx.Provider
      value={{
        settings,
        services,
        loading,
        error,
        notSetUp,
        today: todayIn(tz),
        timeZoneValid: isValidTimeZone(tz),
        reload,
        setSettings: setSettingsState,
        setServices,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAdminData(): AdminData {
  const value = useContext(Ctx);
  if (!value) throw new Error('useAdminData must be used inside AdminDataProvider');
  return value;
}
