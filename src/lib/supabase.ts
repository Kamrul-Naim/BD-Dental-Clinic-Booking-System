import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

function looksConfigured(value: string | undefined): value is string {
  return typeof value === 'string' && value.trim() !== '' && !value.includes('PASTE_');
}

/** True only when both environment variables hold real values. */
export const isSupabaseConfigured =
  looksConfigured(url) && looksConfigured(anonKey) && /^https?:\/\//.test(url);

const client: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, anonKey as string, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null;

/**
 * The Supabase client. The app renders a setup screen instead of any page
 * that would call this when the environment variables are missing.
 */
export function db(): SupabaseClient {
  if (!client) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return client;
}
