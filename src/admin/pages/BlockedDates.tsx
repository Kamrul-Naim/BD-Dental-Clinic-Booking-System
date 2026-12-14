import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { db } from '../../lib/supabase';
import { messageOf } from '../../lib/errors';
import { formatDateLong, isCalendarDate } from '../../lib/time';
import type { BlockedDate } from '../../lib/types';
import { useAdminData } from '../AdminData';
import { useToast } from '../ui/Toast';
import { ConfirmDialog } from '../ui/Dialog';
import { ErrorBlock, LoadingBlock, PageHeader } from '../ui/parts';
import { Icon } from '../../components/ui/Icon';
import { Spinner } from '../../components/ui/Spinner';

export function BlockedDatesPage() {
  const { today } = useAdminData();
  const toast = useToast();
  const [list, setList] = useState<BlockedDate[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');

  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<{ date?: string; reason?: string }>({});
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [toRemove, setToRemove] = useState<BlockedDate | null>(null);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const { data, error } = await db().from('blocked_dates').select('*').order('blocked_date');
      if (error) {
        setLoadError(messageOf(error));
        setStatus('error');
        return;
      }
      setList((data ?? []) as BlockedDate[]);
      setStatus('ready');
    } catch (e) {
      setLoadError(messageOf(e));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!isCalendarDate(date)) next.date = 'Choose the date the clinic is closed.';
    else if (list.some((b) => b.blocked_date === date)) next.date = 'That date is already blocked.';
    if (reason.length > 200) next.reason = 'Keep the reason under 200 characters.';
    setErrors(next);
    if (next.date) return document.getElementById('bd-date')?.focus();
    if (next.reason) return document.getElementById('bd-reason')?.focus();

    setAdding(true);
    setAddError(null);
    try {
      const { data, error } = await db()
        .from('blocked_dates')
        .insert({ blocked_date: date, reason: reason.trim() || null })
        .select('*')
        .single();
      if (error || !data) {
        const msg = error?.code === '23505' ? 'That date is already blocked.' : messageOf(error);
        setAddError(msg);
        return;
      }
      const row = data as BlockedDate;
      setList((l) => [...l, row].sort((a, b) => a.blocked_date.localeCompare(b.blocked_date)));
      setDate('');
      setReason('');
      toast.success(`Blocked: ${formatDateLong(row.blocked_date)}`);
    } catch (err) {
      setAddError(messageOf(err));
    } finally {
      setAdding(false);
    }
  };

  const remove = async () => {
    if (!toRemove) return;
    setRemoving(true);
    try {
      const { data, error } = await db().from('blocked_dates').delete().eq('id', toRemove.id).select('id');
      if (error || !data?.length) {
        toast.error(messageOf(error, 'That date couldn’t be removed. Reload the page and try again.'));
        return;
      }
      setList((l) => l.filter((b) => b.id !== toRemove.id));
      toast.success(`Removed: ${formatDateLong(toRemove.blocked_date)} is open for booking again`);
      setToRemove(null);
    } catch (err) {
      toast.error(messageOf(err));
    } finally {
      setRemoving(false);
    }
  };

  const upcoming = list.filter((b) => b.blocked_date >= today);
  const past = list.filter((b) => b.blocked_date < today).reverse();

  const row = (b: BlockedDate, isPast = false) => (
    <li key={b.id} className="blocked-item" data-past={isPast || undefined}>
      <span className="blocked-icon" aria-hidden="true">
        <Icon name="ban" size={18} />
      </span>
      <div className="blocked-main">
        <p className="cell-strong">{formatDateLong(b.blocked_date)}</p>
        <p className="cell-sub">{b.reason || 'No reason given'}</p>
      </div>
      {!isPast ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setToRemove(b)}>
          Remove<span className="sr-only"> {formatDateLong(b.blocked_date)}</span>
        </button>
      ) : null}
    </li>
  );

  return (
    <div className="admin-page">
      <PageHeader
        title="Blocked dates"
        lead="Close the clinic for a holiday, training day or anything else. Nobody can book online on a blocked date."
      />

      <div className="blocked-layout">
        <form className="panel blocked-form" onSubmit={add} noValidate>
          <h2 className="panel-title">Block a date</h2>
          <div className="field" data-invalid={!!errors.date || undefined}>
            <label htmlFor="bd-date">Date</label>
            <input
              id="bd-date"
              type="date"
              min={today}
              value={date}
              aria-invalid={!!errors.date || undefined}
              aria-describedby={errors.date ? 'bd-date-error' : undefined}
              onChange={(e) => {
                setDate(e.target.value);
                setErrors((x) => ({ ...x, date: undefined }));
              }}
            />
            {errors.date ? (
              <p className="field-error" id="bd-date-error">
                {errors.date}
              </p>
            ) : null}
          </div>
          <div className="field" data-invalid={!!errors.reason || undefined}>
            <label htmlFor="bd-reason">
              Reason <span className="optional">(optional)</span>
            </label>
            <p className="field-hint" id="bd-reason-hint">
              For your team. Patients only see that the day is closed.
            </p>
            <input
              id="bd-reason"
              value={reason}
              maxLength={200}
              aria-invalid={!!errors.reason || undefined}
              aria-describedby={`bd-reason-hint${errors.reason ? ' bd-reason-error' : ''}`}
              onChange={(e) => setReason(e.target.value)}
            />
            {errors.reason ? (
              <p className="field-error" id="bd-reason-error">
                {errors.reason}
              </p>
            ) : null}
          </div>
          {addError ? (
            <p className="inline-alert" role="alert">
              {addError}
            </p>
          ) : null}
          <button type="submit" className="btn btn-primary" disabled={adding}>
            {adding ? <Spinner size={18} /> : <Icon name="plus" size={18} />}
            {adding ? 'Blocking…' : 'Block this date'}
          </button>
          <p className="muted small">Blocking a date doesn’t cancel bookings already on it. Check Appointments.</p>
        </form>

        <section className="panel" aria-labelledby="blocked-list-title">
          <h2 className="panel-title" id="blocked-list-title">
            Upcoming blocked dates
          </h2>
          {status === 'loading' ? (
            <LoadingBlock label="Loading blocked dates" />
          ) : status === 'error' ? (
            <ErrorBlock message={loadError} onRetry={() => void load()} />
          ) : upcoming.length === 0 ? (
            <p className="panel-empty">No blocked dates ahead. Every open day can be booked.</p>
          ) : (
            <ul className="blocked-list">{upcoming.map((b) => row(b))}</ul>
          )}
          {status === 'ready' && past.length ? (
            <details className="past-details">
              <summary>Past blocked dates ({past.length})</summary>
              <ul className="blocked-list">{past.map((b) => row(b, true))}</ul>
            </details>
          ) : null}
        </section>
      </div>

      <ConfirmDialog
        open={!!toRemove}
        title="Remove this blocked date?"
        body={
          <p>
            {toRemove ? formatDateLong(toRemove.blocked_date) : ''} opens for online booking again, following your
            business hours.
          </p>
        }
        confirmLabel="Remove blocked date"
        cancelLabel="Keep it blocked"
        busy={removing}
        onCancel={() => setToRemove(null)}
        onConfirm={() => void remove()}
      />
    </div>
  );
}
