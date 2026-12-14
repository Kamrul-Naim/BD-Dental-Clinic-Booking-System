export interface DbError {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
}

/** No tables yet: the Full Setup SQL hasn't been run. */
export function isMissingTable(error: DbError | null | undefined): boolean {
  return !!error && (error.code === 'PGRST205' || error.code === '42P01');
}

/** The get_booked_slots function is missing: the database is from an older guide. */
export function isMissingFunction(error: DbError | null | undefined): boolean {
  return !!error && error.code === 'PGRST202';
}

/** Two active bookings would overlap (exclusion constraint). */
export function isOverlap(error: DbError | null | undefined): boolean {
  return !!error && error.code === '23P01';
}

/** The database's own message, which is written for people. */
export function messageOf(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = String((error as DbError).message ?? '').trim();
    if (message && message !== 'Failed to fetch' && message !== 'TypeError: Failed to fetch') return message;
    if (message) return 'We couldn’t reach the server. Check your connection and try again.';
  }
  return fallback;
}
