import { useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { db } from '../lib/supabase';
import { isMissingTable, messageOf } from '../lib/errors';

export type AdminAuth =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'checking'; user: User }
  | { status: 'admin'; user: User }
  | { status: 'not-admin'; user: User }
  | { status: 'error'; user: User; message: string; notSetUp: boolean };

interface CheckResult {
  userId: string;
  result: 'admin' | 'not-admin' | 'error';
  message?: string;
  notSetUp?: boolean;
}

/**
 * Supabase Auth session + admin check.
 * Admin access is decided only by a row in admin_users whose user_id is the
 * signed-in user's id. Email is never used for this.
 */
export function useAdminAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const client = db();
    let active = true;
    client.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session);
        setSessionReady(true);
      })
      .catch(() => {
        if (active) setSessionReady(true);
      });
    // Keep this callback synchronous: Supabase calls made inside it can deadlock.
    const { data } = client.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setSessionReady(true);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!userId) {
      setCheck(null);
      return;
    }
    let cancelled = false;
    setCheck(null);
    (async () => {
      try {
        const { data, error } = await db().from('admin_users').select('id').eq('user_id', userId).maybeSingle();
        if (cancelled) return;
        if (error) {
          setCheck({ userId, result: 'error', message: messageOf(error), notSetUp: isMissingTable(error) });
        } else {
          setCheck({ userId, result: data ? 'admin' : 'not-admin' });
        }
      } catch (error) {
        if (!cancelled) setCheck({ userId, result: 'error', message: messageOf(error), notSetUp: false });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const signOut = useCallback(async () => {
    await db().auth.signOut();
  }, []);

  let auth: AdminAuth;
  if (!sessionReady) auth = { status: 'loading' };
  else if (!session) auth = { status: 'signed-out' };
  else if (!check || check.userId !== session.user.id) auth = { status: 'checking', user: session.user };
  else if (check.result === 'admin') auth = { status: 'admin', user: session.user };
  else if (check.result === 'not-admin') auth = { status: 'not-admin', user: session.user };
  else
    auth = {
      status: 'error',
      user: session.user,
      message: check.message ?? 'We couldn’t check your access.',
      notSetUp: !!check.notSetUp,
    };

  return { auth, retry, signOut };
}
