import { useEffect, useState, type FormEvent } from 'react';
import { db } from '../../lib/supabase';
import { messageOf } from '../../lib/errors';
import { formatWallTime, isValidTimeZone, nowInTimeZone } from '../../lib/time';
import type { ClinicSettings } from '../../lib/types';
import { site } from '../../config/site';
import { useAdminData } from '../AdminData';
import { useToast } from '../ui/Toast';
import { ErrorBlock, LoadingBlock, PageHeader } from '../ui/parts';
import { Spinner } from '../../components/ui/Spinner';
import { Field } from './Services';
import { TimeZoneSelect, allTimeZones } from '../TimeZoneSelect';

interface Draft {
  clinic_name: string;
  clinic_email: string;
  clinic_phone: string;
  clinic_address: string;
  slot_interval_minutes: string;
  booking_notice_hours: string;
  time_zone: string;
}
type Errors = Partial<Record<keyof Draft, string>>;

const INTERVALS = [5, 10, 15, 20, 30, 45, 60];

function toDraft(s: ClinicSettings | null): Draft {
  return {
    clinic_name: s?.clinic_name ?? '',
    clinic_email: s?.clinic_email ?? '',
    clinic_phone: s?.clinic_phone ?? '',
    clinic_address: s?.clinic_address ?? '',
    slot_interval_minutes: String(s?.slot_interval_minutes ?? 30),
    booking_notice_hours: String(s?.booking_notice_hours ?? 2),
    time_zone: s?.time_zone ?? '',
  };
}

function validate(d: Draft): Errors {
  const e: Errors = {};
  if (!d.clinic_name.trim()) e.clinic_name = 'Enter your clinic’s name.';
  if (d.clinic_email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.clinic_email.trim()))
    e.clinic_email = 'Enter an email address, like hello@yourclinic.com.';
  const interval = Number(d.slot_interval_minutes);
  if (!Number.isInteger(interval) || interval < 5 || interval > 240) e.slot_interval_minutes = 'Choose a slot interval.';
  const notice = Number(d.booking_notice_hours);
  if (!Number.isInteger(notice) || notice < 0 || notice > 720) e.booking_notice_hours = 'Enter whole hours from 0 to 720.';
  if (!d.time_zone || !allTimeZones().includes(d.time_zone) || !isValidTimeZone(d.time_zone))
    e.time_zone = 'Choose your time zone from the list.';
  return e;
}

export function SettingsPage() {
  const { settings, loading, error, reload, setSettings } = useAdminData();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(toDraft(settings));
  }, [settings]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validate(draft);
    setErrors(found);
    const first = (Object.keys(draft) as (keyof Draft)[]).find((k) => found[k]);
    if (first) {
      document.getElementById(`set-${first}`)?.focus();
      return;
    }
    const payload = {
      clinic_name: draft.clinic_name.trim(),
      clinic_email: draft.clinic_email.trim() || null,
      clinic_phone: draft.clinic_phone.trim() || null,
      clinic_address: draft.clinic_address.trim() || null,
      slot_interval_minutes: Number(draft.slot_interval_minutes),
      booking_notice_hours: Number(draft.booking_notice_hours),
      time_zone: draft.time_zone,
    };
    setSaving(true);
    setFormError(null);
    try {
      const q = settings
        ? db().from('clinic_settings').update(payload).eq('id', settings.id).select('*').single()
        : db().from('clinic_settings').insert(payload).select('*').single();
      const { data, error: err } = await q;
      if (err || !data) {
        const msg = messageOf(err, 'Your settings couldn’t be saved. Please try again.');
        setFormError(msg);
        toast.error(msg);
        return;
      }
      setSettings(data as ClinicSettings);
      toast.success('Settings saved');
    } catch (err) {
      const msg = messageOf(err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const intervalOptions = INTERVALS.includes(Number(draft.slot_interval_minutes))
    ? INTERVALS
    : [...INTERVALS, Number(draft.slot_interval_minutes)].sort((a, b) => a - b);

  const localNow = isValidTimeZone(draft.time_zone) ? formatWallTime(nowInTimeZone(draft.time_zone)) : null;

  return (
    <div className="admin-page">
      <PageHeader
        title="Clinic settings"
        lead="Your name, contact details and address appear on the website. Booking rules apply to online requests."
      />

      {loading ? (
        <LoadingBlock label="Loading settings" />
      ) : error ? (
        <ErrorBlock message={error} onRetry={reload} />
      ) : (
        <form className="settings-form" onSubmit={submit} noValidate>
          <section className="panel" aria-labelledby="set-clinic-title">
            <h2 className="panel-title" id="set-clinic-title">
              Clinic details
            </h2>
            <div className="settings-grid">
              <Field id="set-clinic_name" label="Clinic name" error={errors.clinic_name}>
                <input
                  id="set-clinic_name"
                  value={draft.clinic_name}
                  maxLength={120}
                  autoComplete="organization"
                  aria-invalid={!!errors.clinic_name || undefined}
                  aria-describedby={errors.clinic_name ? 'set-clinic_name-error' : undefined}
                  onChange={(e) => set('clinic_name', e.target.value)}
                />
              </Field>
              <Field id="set-clinic_phone" label="Phone" optional error={errors.clinic_phone}>
                <input
                  id="set-clinic_phone"
                  type="tel"
                  value={draft.clinic_phone}
                  autoComplete="tel"
                  onChange={(e) => set('clinic_phone', e.target.value)}
                />
              </Field>
              <Field id="set-clinic_email" label="Email" optional error={errors.clinic_email}>
                <input
                  id="set-clinic_email"
                  type="email"
                  value={draft.clinic_email}
                  autoComplete="email"
                  aria-invalid={!!errors.clinic_email || undefined}
                  aria-describedby={errors.clinic_email ? 'set-clinic_email-error' : undefined}
                  onChange={(e) => set('clinic_email', e.target.value)}
                />
              </Field>
              <div className="span-2">
                <Field id="set-clinic_address" label="Address" optional hint="As patients should read it, on one or two lines.">
                  <textarea
                    id="set-clinic_address"
                    rows={2}
                    value={draft.clinic_address}
                    aria-describedby="set-clinic_address-hint"
                    onChange={(e) => set('clinic_address', e.target.value)}
                  />
                </Field>
              </div>
            </div>
          </section>

          <section className="panel" aria-labelledby="set-booking-title">
            <h2 className="panel-title" id="set-booking-title">
              Online booking
            </h2>
            <div className="settings-grid">
              <div className="span-2">
                <div className="field" data-invalid={!!errors.time_zone || undefined}>
                  <label htmlFor="set-time_zone">Business time zone</label>
                  <p className="field-hint" id="set-time_zone-hint">
                    Booking times and notice are worked out in this time zone, wherever the patient is.
                    {localNow ? ` It’s ${localNow} there now.` : ''}
                  </p>
                  <TimeZoneSelect
                    id="set-time_zone"
                    value={draft.time_zone}
                    invalid={!!errors.time_zone}
                    describedBy={`set-time_zone-hint${errors.time_zone ? ' set-time_zone-error' : ''}`}
                    onChange={(tz) => set('time_zone', tz)}
                  />
                  {errors.time_zone ? (
                    <p className="field-error" id="set-time_zone-error">
                      {errors.time_zone}
                    </p>
                  ) : null}
                  {draft.time_zone === site.sampleTimeZone ? (
                    <p className="notice compact" data-tone="info">
                      This is the sample time zone from setup. Check it matches where your clinic is.
                    </p>
                  ) : null}
                </div>
              </div>
              <Field
                id="set-slot_interval_minutes"
                label="Time between start times"
                hint="How often a new appointment can start, for example every 30 minutes."
                error={errors.slot_interval_minutes}
              >
                <select
                  id="set-slot_interval_minutes"
                  value={draft.slot_interval_minutes}
                  aria-describedby="set-slot_interval_minutes-hint"
                  onChange={(e) => set('slot_interval_minutes', e.target.value)}
                >
                  {intervalOptions.map((m) => (
                    <option key={m} value={String(m)}>
                      Every {m} minutes
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                id="set-booking_notice_hours"
                label="Booking notice in hours"
                hint="The shortest time ahead a patient can book online. 0 allows same-hour requests."
                error={errors.booking_notice_hours}
              >
                <input
                  id="set-booking_notice_hours"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={720}
                  step={1}
                  value={draft.booking_notice_hours}
                  aria-invalid={!!errors.booking_notice_hours || undefined}
                  aria-describedby={`set-booking_notice_hours-hint${errors.booking_notice_hours ? ' set-booking_notice_hours-error' : ''}`}
                  onChange={(e) => set('booking_notice_hours', e.target.value)}
                />
              </Field>
            </div>
          </section>

          {formError ? (
            <p className="inline-alert" role="alert">
              {formError}
            </p>
          ) : null}

          <div className="form-foot sticky-foot">
            <p className="muted small">Changes show on the website as soon as you save.</p>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Spinner size={18} /> : null}
              {saving ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
