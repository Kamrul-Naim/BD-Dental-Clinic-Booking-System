import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { db } from '../../lib/supabase';
import { messageOf } from '../../lib/errors';
import { WEEKDAY_NAMES, displayTime, minutesToTime, timeToMinutes } from '../../lib/time';
import type { BusinessHours } from '../../lib/types';
import { site } from '../../config/site';
import { useToast } from '../ui/Toast';
import { ErrorBlock, LoadingBlock, PageHeader } from '../ui/parts';
import { Spinner } from '../../components/ui/Spinner';

interface DayDraft {
  weekday: number;
  id: string | null;
  is_open: boolean;
  start: string; // 'HH:MM'
  end: string;
}

function draftsFrom(rows: BusinessHours[]): DayDraft[] {
  return Array.from({ length: 7 }, (_, i) => {
    const weekday = (site.weekStartsOn + i) % 7;
    const row = rows.find((r) => r.weekday === weekday);
    return {
      weekday,
      id: row?.id ?? null,
      is_open: row?.is_open ?? false,
      start: displayTime(row?.start_time ?? '09:00'),
      end: displayTime(row?.end_time ?? '17:00'),
    };
  });
}

const same = (a: DayDraft, b: DayDraft) =>
  a.is_open === b.is_open && a.start === b.start && a.end === b.end && a.id === b.id;

export function HoursPage() {
  const toast = useToast();
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [saved, setSaved] = useState<DayDraft[]>([]);
  const [draft, setDraft] = useState<DayDraft[]>([]);
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const { data, error } = await db().from('business_hours').select('*').order('weekday');
      if (error) {
        setLoadError(messageOf(error));
        setStatus('error');
        return;
      }
      const d = draftsFrom((data ?? []) as BusinessHours[]);
      setSaved(d);
      setDraft(d);
      setStatus('ready');
    } catch (e) {
      setLoadError(messageOf(e));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const dirty = useMemo(() => draft.some((d, i) => !saved[i] || !same(d, saved[i])), [draft, saved]);

  const update = (weekday: number, patch: Partial<DayDraft>) => {
    setDraft((list) => list.map((d) => (d.weekday === weekday ? { ...d, ...patch } : d)));
    if (errors[weekday]) setErrors((e) => ({ ...e, [weekday]: '' }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: Record<number, string> = {};
    for (const d of draft) {
      const s = timeToMinutes(d.start);
      const en = timeToMinutes(d.end);
      if (s === null || en === null) found[d.weekday] = 'Enter both times, like 09:00 and 17:00.';
      else if (en <= s) found[d.weekday] = 'Closing time must be after opening time.';
    }
    setErrors(found);
    const firstBad = draft.find((d) => found[d.weekday]);
    if (firstBad) {
      document.getElementById(`hours-start-${firstBad.weekday}`)?.focus();
      return;
    }

    setSaving(true);
    setFormError(null);
    const changed = draft.filter((d, i) => !saved[i] || !same(d, saved[i]));
    const results = await Promise.all(
      changed.map(async (d) => {
        const payload = {
          is_open: d.is_open,
          start_time: minutesToTime(timeToMinutes(d.start) as number),
          end_time: minutesToTime(timeToMinutes(d.end) as number),
        };
        try {
          const q = d.id
            ? db().from('business_hours').update(payload).eq('id', d.id).select('*').single()
            : db().from('business_hours').insert({ ...payload, weekday: d.weekday }).select('*').single();
          const { data, error } = await q;
          if (error || !data) return { weekday: d.weekday, error: messageOf(error, 'Not saved.') };
          return { weekday: d.weekday, row: data as BusinessHours };
        } catch (err) {
          return { weekday: d.weekday, error: messageOf(err) };
        }
      }),
    );
    setSaving(false);

    const failed = results.filter((r) => 'error' in r);
    const okRows = results.filter((r): r is { weekday: number; row: BusinessHours } => 'row' in r);
    if (okRows.length) {
      setSaved((list) =>
        list.map((d) => {
          const r = okRows.find((x) => x.weekday === d.weekday)?.row;
          return r
            ? { weekday: d.weekday, id: r.id, is_open: r.is_open, start: displayTime(r.start_time), end: displayTime(r.end_time) }
            : d;
        }),
      );
      setDraft((list) =>
        list.map((d) => {
          const r = okRows.find((x) => x.weekday === d.weekday)?.row;
          return r ? { ...d, id: r.id } : d;
        }),
      );
    }
    if (failed.length) {
      const names = failed.map((f) => WEEKDAY_NAMES[f.weekday]).join(', ');
      const msg = `${names} not saved: ${(failed[0] as { error: string }).error}`;
      setFormError(msg);
      toast.error(msg);
    } else {
      toast.success('Opening hours saved');
    }
  };

  return (
    <div className="admin-page">
      <PageHeader
        title="Business hours"
        lead="Online booking offers times only inside these hours. A visit must finish by closing time."
      />

      {status === 'loading' ? (
        <LoadingBlock label="Loading opening hours" />
      ) : status === 'error' ? (
        <ErrorBlock message={loadError} onRetry={() => void load()} />
      ) : (
        <form className="panel hours-form" onSubmit={submit} noValidate>
          <ul className="hours-list">
            {draft.map((d) => {
              const err = errors[d.weekday];
              const name = WEEKDAY_NAMES[d.weekday];
              return (
                <li key={d.weekday} data-closed={!d.is_open || undefined} data-invalid={!!err || undefined}>
                  <div className="hours-day">
                    <label className="switch" htmlFor={`hours-open-${d.weekday}`}>
                      <input
                        id={`hours-open-${d.weekday}`}
                        type="checkbox"
                        role="switch"
                        checked={d.is_open}
                        onChange={(e) => update(d.weekday, { is_open: e.target.checked })}
                      />
                      <span className="switch-track" aria-hidden="true" />
                      <span className="hours-name">{name}</span>
                    </label>
                    <span className="hours-state">{d.is_open ? 'Open' : 'Closed'}</span>
                  </div>
                  <div className="hours-times">
                    <div className="field">
                      <label htmlFor={`hours-start-${d.weekday}`}>Opens</label>
                      <input
                        id={`hours-start-${d.weekday}`}
                        type="time"
                        step={300}
                        value={d.start}
                        disabled={!d.is_open}
                        aria-invalid={!!err || undefined}
                        aria-describedby={err ? `hours-err-${d.weekday}` : undefined}
                        onChange={(e) => update(d.weekday, { start: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor={`hours-end-${d.weekday}`}>Closes</label>
                      <input
                        id={`hours-end-${d.weekday}`}
                        type="time"
                        step={300}
                        value={d.end}
                        disabled={!d.is_open}
                        aria-invalid={!!err || undefined}
                        aria-describedby={err ? `hours-err-${d.weekday}` : undefined}
                        onChange={(e) => update(d.weekday, { end: e.target.value })}
                      />
                    </div>
                  </div>
                  {err ? (
                    <p className="field-error hours-error" id={`hours-err-${d.weekday}`}>
                      {name}: {err}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>

          {formError ? (
            <p className="inline-alert" role="alert">
              {formError}
            </p>
          ) : null}

          <div className="form-foot">
            <p className="muted small" aria-live="polite">
              {dirty ? 'You have unsaved changes.' : 'All changes saved.'}
            </p>
            <div className="row-actions">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!dirty || saving}
                onClick={() => {
                  setDraft(saved);
                  setErrors({});
                  setFormError(null);
                }}
              >
                Undo changes
              </button>
              <button type="submit" className="btn btn-primary" disabled={!dirty || saving}>
                {saving ? <Spinner size={18} /> : null}
                {saving ? 'Saving…' : 'Save hours'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
