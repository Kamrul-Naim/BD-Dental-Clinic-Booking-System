import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type RefObject } from 'react';
import { site } from '../../config/site';
import { db } from '../../lib/supabase';
import { buildAvailability, type DayAvailability } from '../../lib/availability';
import { isMissingFunction, isOverlap, messageOf } from '../../lib/errors';
import { formatDuration, formatPrice, telHref } from '../../lib/format';
import {
  addDays,
  dayParts,
  formatDateLong,
  formatWallTime,
  isValidTimeZone,
  nowInTimeZone,
  timeOfDayOf,
  todayIn,
} from '../../lib/time';
import type { BusyTime, CalendarDate, Service, Slot } from '../../lib/types';
import { Icon } from '../ui/Icon';
import { Spinner } from '../ui/Spinner';
import type { PublicData, PublicState } from './usePublicData';
import type { Preselect } from './PublicSite';
import { StateMessage } from './StateMessage';

type Step = 1 | 2 | 3 | 4;

interface Details {
  full_name: string;
  email: string;
  phone: string;
  notes: string;
}
type FieldErrors = Partial<Record<keyof Details, string>>;

type BusyState =
  | { status: 'loading' }
  | { status: 'ready'; busy: BusyTime[]; now: Date; dates: CalendarDate[] }
  | { status: 'error' }
  | { status: 'missing-function' };

interface Received {
  service: Service;
  date: CalendarDate;
  slot: Slot;
  details: Details;
}

const STEPS: { n: Step; label: string }[] = [
  { n: 1, label: 'Treatment' },
  { n: 2, label: 'Date and time' },
  { n: 3, label: 'Your details' },
];

const EMPTY_DETAILS: Details = { full_name: '', email: '', phone: '', notes: '' };
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function validate(d: Details): FieldErrors {
  const errors: FieldErrors = {};
  if (d.full_name.trim().length < 2) errors.full_name = 'Enter your full name.';
  if (!EMAIL_RE.test(d.email.trim())) errors.email = 'Enter an email address, like name@example.com.';
  const digits = d.phone.replace(/\D/g, '');
  if (digits.length < 6 || d.phone.trim().length > 30) errors.phone = 'Enter a phone number we can call you on.';
  if (d.notes.length > 1000) errors.notes = 'Keep notes under 1,000 characters.';
  return errors;
}

interface Props {
  state: PublicState;
  onRetry: () => void;
  preselect: Preselect | null;
}

export function Booking({ state, onRetry, preselect }: Props) {
  return (
    <section id="book" className="section booking" aria-labelledby="book-title">
      <div className="wrap">
        <header className="section-head booking-head">
          <h2 id="book-title">{site.booking.title}</h2>
          <p className="section-lead">{site.booking.lead}</p>
        </header>
        <BookingBody state={state} onRetry={onRetry} preselect={preselect} />
      </div>
    </section>
  );
}

function BookingBody({ state, onRetry, preselect }: Props) {
  if (state.status === 'loading') {
    return (
      <div className="booking-shell booking-loading" aria-busy="true">
        <PageLoader label="Loading online booking" />
      </div>
    );
  }
  if (state.status === 'not-set-up') {
    return (
      <div className="booking-shell">
        <StateMessage
          title="Online booking isn’t set up yet."
          owner="Run the Full Setup SQL from the guide in the Supabase SQL Editor."
        />
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div className="booking-shell">
        <StateMessage
          title="We couldn’t load online booking."
          body={state.message}
          action={{ label: 'Try again', onClick: onRetry }}
          alert
        />
      </div>
    );
  }

  const { data } = state;
  const phone = data.settings?.clinic_phone ?? null;
  const callLine = phone ? `To book now, call ${phone}.` : undefined;

  if (data.timeZoneColumnMissing) {
    return <NeedsUpdate callLine={callLine} />;
  }
  if (!data.settings) {
    return (
      <div className="booking-shell">
        <StateMessage
          title="Online booking isn’t set up yet."
          body={callLine}
          owner="Add your clinic details in the dashboard Settings."
        />
      </div>
    );
  }
  if (!isValidTimeZone(data.settings.time_zone)) {
    return (
      <div className="booking-shell">
        <StateMessage
          title="Online booking isn’t set up yet."
          body={callLine}
          owner="Choose your business time zone in the dashboard Settings."
        />
      </div>
    );
  }

  return <BookingFlow data={data} timeZone={data.settings.time_zone} preselect={preselect} />;
}

function NeedsUpdate({ callLine }: { callLine?: string }) {
  return (
    <div className="booking-shell">
      <StateMessage
        title="Online booking needs a database update."
        body={callLine}
        owner="This database was set up with an earlier version of the guide. Don’t run the Full Setup SQL again: it can’t update existing tables. Run supabase/update-existing.sql in the SQL Editor instead."
      />
    </div>
  );
}

function PageLoader({ label }: { label: string }) {
  return (
    <div className="booking-loader" role="status">
      <Spinner size={24} />
      <span>{label}…</span>
    </div>
  );
}

function BookingFlow({ data, timeZone, preselect }: { data: PublicData; timeZone: string; preselect: Preselect | null }) {
  const { services, hours, blocked, settings } = data;
  const phone = settings?.clinic_phone ?? null;

  const [step, setStep] = useState<Step>(1);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [date, setDate] = useState<CalendarDate | null>(null);
  const [startKey, setStartKey] = useState<string | null>(null); // 'HH:MM:SS'
  const [details, setDetails] = useState<Details>(EMPTY_DETAILS);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [timeTaken, setTimeTaken] = useState(false);
  const [received, setReceived] = useState<Received | null>(null);
  const [busyState, setBusyState] = useState<BusyState>({ status: 'loading' });

  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef<Step>(step);
  const panelRef = useRef<HTMLDivElement>(null);
  const service = services.find((s) => s.id === serviceId) ?? null;

  // ---- busy times from get_booked_slots (never the appointments table) ----
  const loadBusy = useCallback(async () => {
    setBusyState({ status: 'loading' });
    const today = todayIn(timeZone);
    const dates = Array.from({ length: site.bookingWindowDays }, (_, i) => addDays(today, i));
    try {
      const { data: rows, error } = await db().rpc('get_booked_slots', {
        p_from: dates[0],
        p_to: dates[dates.length - 1],
      });
      if (error) {
        setBusyState(isMissingFunction(error) ? { status: 'missing-function' } : { status: 'error' });
        return;
      }
      setBusyState({ status: 'ready', busy: (rows ?? []) as BusyTime[], now: nowInTimeZone(timeZone), dates });
    } catch {
      setBusyState({ status: 'error' });
    }
  }, [timeZone]);

  useEffect(() => {
    void loadBusy();
  }, [loadBusy]);

  // ---- availability for the chosen treatment ----
  const days: DayAvailability[] = useMemo(() => {
    if (busyState.status !== 'ready' || !service || !settings) return [];
    return buildAvailability({
      dates: busyState.dates,
      hours,
      blocked,
      busy: busyState.busy,
      durationMinutes: service.duration_minutes,
      intervalMinutes: settings.slot_interval_minutes,
      noticeHours: settings.booking_notice_hours,
      now: busyState.now,
    });
  }, [busyState, service, settings, hours, blocked]);

  const day = days.find((d) => d.date === date) ?? null;
  const slot = day?.slots.find((s) => timeOfDayOf(s.start) === startKey) ?? null;

  // Keep the chosen date and time valid when availability changes.
  useEffect(() => {
    if (!days.length) return;
    if (!date || !days.some((d) => d.date === date && d.status === 'open')) {
      const first = days.find((d) => d.status === 'open');
      setDate(first ? first.date : null);
      setStartKey(null);
    }
  }, [days, date]);

  useEffect(() => {
    if (startKey && day && !day.slots.some((s) => timeOfDayOf(s.start) === startKey)) setStartKey(null);
  }, [day, startKey]);

  // A "Book this treatment" click, or the hero's next-free-time card (which also picks the day and time).
  useEffect(() => {
    if (!preselect) return;
    if (!services.some((s) => s.id === preselect.serviceId)) return;
    setServiceId(preselect.serviceId);
    if (preselect.date) setDate(preselect.date);
    setStartKey(preselect.startKey ?? null);
    setReceived(null);
    setStep(2);
  }, [preselect, services]);

  // Move focus to the new step's heading so keyboard and screen reader users follow along.
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    headingRef.current?.focus({ preventScroll: true });
    const panel = panelRef.current;
    if (panel && panel.getBoundingClientRect().top < 80) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      panel.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    }
  }, [step]);

  const goTo = (next: Step) => {
    setSubmitError(null);
    if (next === 2) {
      setTimeTaken(false);
      void loadBusy();
    }
    setStep(next);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!service || !date || !slot || submitting) return;
    const found = validate(details);
    setErrors(found);
    const firstInvalid = (['full_name', 'email', 'phone', 'notes'] as const).find((k) => found[k]);
    if (firstInvalid) {
      document.getElementById(`bk-${firstInvalid}`)?.focus();
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      // Insert only: visitors can't read appointments, so no .select() here.
      const { error } = await db()
        .from('appointments')
        .insert({
          full_name: details.full_name.trim(),
          email: details.email.trim(),
          phone: details.phone.trim(),
          service_id: service.id,
          appointment_date: date,
          start_time: timeOfDayOf(slot.start),
          end_time: timeOfDayOf(slot.end),
          notes: details.notes.trim() || null,
        });
      if (error) {
        if (isOverlap(error)) {
          setStartKey(null);
          setTimeTaken(true);
          setStep(2);
          void loadBusy();
        } else {
          setSubmitError(messageOf(error));
        }
        return;
      }
      setReceived({ service, date, slot, details });
      setStep(4);
    } catch (error) {
      setSubmitError(messageOf(error));
    } finally {
      setSubmitting(false);
    }
  };

  const startOver = () => {
    setReceived(null);
    setServiceId(null);
    setStartKey(null);
    setDetails(EMPTY_DETAILS);
    setErrors({});
    setStep(1);
    void loadBusy();
  };

  if (busyState.status === 'missing-function') {
    return <NeedsUpdate callLine={phone ? `To book now, call ${phone}.` : undefined} />;
  }

  const canReach = (n: Step) => n === 1 || (n === 2 && !!service) || (n === 3 && !!service && !!slot);

  return (
    <div className="booking-shell booking-layout" data-done={step === 4 || undefined}>
      <div className="booking-main" ref={panelRef}>
        {step !== 4 ? (
          <ol className="stepper" aria-label="Booking steps">
            {STEPS.map(({ n, label }) => {
              const state = n === step ? 'current' : n < step ? 'done' : 'todo';
              const content = (
                <>
                  <span className="stepper-num tnum" aria-hidden="true">
                    {state === 'done' ? <Icon name="check" size={16} /> : n}
                  </span>
                  <span className="stepper-label">{label}</span>
                  {state === 'done' ? <span className="sr-only"> (done)</span> : null}
                </>
              );
              return (
                <li key={n} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
                  {state === 'done' && canReach(n) ? (
                    <button type="button" className="stepper-item" onClick={() => goTo(n)}>
                      {content}
                    </button>
                  ) : (
                    <span className="stepper-item">{content}</span>
                  )}
                </li>
              );
            })}
          </ol>
        ) : null}

        <div className="step-panel" key={step}>
          {step === 1 && (
            <StepService
              headingRef={headingRef}
              services={services}
              serviceId={serviceId}
              phone={phone}
              onChoose={(id) => {
                if (id !== serviceId) setStartKey(null);
                setServiceId(id);
              }}
              onNext={() => goTo(2)}
            />
          )}

          {step === 2 && service && (
            <StepTime
              headingRef={headingRef}
              busyState={busyState}
              days={days}
              date={date}
              startKey={startKey}
              timeTaken={timeTaken}
              phone={phone}
              onRetry={() => void loadBusy()}
              onDate={(d) => {
                setDate(d);
                setStartKey(null);
              }}
              onTime={(key) => {
                setStartKey(key);
                setTimeTaken(false);
              }}
              onBack={() => goTo(1)}
              onNext={() => goTo(3)}
              canContinue={!!slot}
            />
          )}

          {step === 3 && service && date && slot && (
            <StepDetails
              headingRef={headingRef}
              details={details}
              errors={errors}
              submitting={submitting}
              submitError={submitError}
              onChange={(key, value) => {
                setDetails((d) => ({ ...d, [key]: value }));
                if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
              }}
              onBack={() => goTo(2)}
              onSubmit={submit}
            />
          )}

          {step === 4 && received && (
            <StepReceived headingRef={headingRef} received={received} phone={phone} onStartOver={startOver} />
          )}
        </div>
      </div>

      {step !== 4 ? (
        <aside className="booking-summary" aria-labelledby="summary-title">
          <h3 id="summary-title">Your appointment</h3>
          <dl>
            <div>
              <dt>Treatment</dt>
              <dd>{service ? service.name : <span className="placeholder-text">Not chosen yet</span>}</dd>
            </div>
            {service ? (
              <div>
                <dt>Length and price</dt>
                <dd className="tnum">
                  {formatDuration(service.duration_minutes)}, {formatPrice(service.price)}
                </dd>
              </div>
            ) : null}
            <div>
              <dt>Date</dt>
              <dd>
                {date && step >= 2 && service ? (
                  formatDateLong(date)
                ) : (
                  <span className="placeholder-text">Not chosen yet</span>
                )}
              </dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd className="tnum">
                {slot ? (
                  `${slot.label} – ${formatWallTime(slot.end)}`
                ) : (
                  <span className="placeholder-text">Not chosen yet</span>
                )}
              </dd>
            </div>
          </dl>
          <p className="summary-note">
            <Icon name="clock" size={18} />
            <span>Your request stays pending until the clinic confirms it by email or phone.</span>
          </p>
        </aside>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 1: treatment

interface StepServiceProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  services: Service[];
  serviceId: string | null;
  phone: string | null;
  onChoose: (id: string) => void;
  onNext: () => void;
}

function StepService({ headingRef, services, serviceId, phone, onChoose, onNext }: StepServiceProps) {
  if (!services.length) {
    return (
      <div>
        <h3 className="step-title" ref={headingRef} tabIndex={-1}>
          Choose a treatment
        </h3>
        <StateMessage
          title="No treatments can be booked online yet."
          body={phone ? `Call ${phone} to book a visit.` : 'Please call the clinic to book a visit.'}
          owner="Add or activate a service in the dashboard under Services."
        />
      </div>
    );
  }
  return (
    <div>
      <h3 className="step-title" ref={headingRef} tabIndex={-1}>
        Choose a treatment
      </h3>
      <p className="step-hint">Not sure? A dental checkup is the right place to start.</p>
      <div className="option-grid" role="group" aria-label="Treatments">
        {services.map((s) => {
          const selected = s.id === serviceId;
          return (
            <button
              key={s.id}
              type="button"
              className="option-card"
              aria-pressed={selected}
              onClick={() => onChoose(s.id)}
            >
              <span className="option-check" aria-hidden="true">
                {selected ? <Icon name="check" size={16} /> : null}
              </span>
              <span className="option-name">{s.name}</span>
              <span className="option-meta tnum">
                <span>{formatDuration(s.duration_minutes)}</span>
                <span>{formatPrice(s.price)}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="step-actions">
        <button type="button" className="btn btn-primary btn-lg" disabled={!serviceId} onClick={onNext}>
          Continue to date and time
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 2: date and time

interface StepTimeProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  busyState: BusyState;
  days: DayAvailability[];
  date: CalendarDate | null;
  startKey: string | null;
  timeTaken: boolean;
  phone: string | null;
  canContinue: boolean;
  onRetry: () => void;
  onDate: (d: CalendarDate) => void;
  onTime: (key: string) => void;
  onBack: () => void;
  onNext: () => void;
}

const DAY_STATUS_LABEL: Record<string, string> = { closed: 'Closed', blocked: 'Closed', full: 'Full' };

function StepTime(props: StepTimeProps) {
  const { headingRef, busyState, days, date, startKey, timeTaken, phone, canContinue } = props;
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const strip = stripRef.current;
    const selected = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (strip && selected) {
      const left = selected.offsetLeft - strip.clientWidth / 2 + selected.clientWidth / 2;
      strip.scrollTo({ left: Math.max(0, left) });
    }
  }, [date, busyState.status]);

  const scrollStrip = (dir: 1 | -1) => {
    const strip = stripRef.current;
    if (strip) strip.scrollBy({ left: dir * strip.clientWidth * 0.8, behavior: 'smooth' });
  };

  const day = days.find((d) => d.date === date) ?? null;
  const groups = useMemo(() => {
    const out: { label: string; slots: Slot[] }[] = [
      { label: 'Morning', slots: [] },
      { label: 'Afternoon', slots: [] },
      { label: 'Evening', slots: [] },
    ];
    for (const s of day?.slots ?? []) {
      const h = s.start.getUTCHours();
      out[h < 12 ? 0 : h < 17 ? 1 : 2].slots.push(s);
    }
    return out.filter((g) => g.slots.length);
  }, [day]);

  const anyOpen = days.some((d) => d.status === 'open');

  return (
    <div>
      <h3 className="step-title" ref={headingRef} tabIndex={-1}>
        Choose a date and time
      </h3>

      {timeTaken ? (
        <p className="inline-alert" role="alert">
          That time was just booked. Please choose another time.
        </p>
      ) : null}

      {busyState.status === 'loading' ? (
        <div aria-busy="true">
          <div className="day-strip-skeleton">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="skeleton day-skeleton" />
            ))}
          </div>
          <div className="time-grid">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="skeleton time-skeleton" />
            ))}
          </div>
          <p className="sr-only" role="status">
            Loading available times
          </p>
        </div>
      ) : busyState.status === 'error' ? (
        <div className="state-message" role="alert">
          <p className="state-title">We couldn’t load the available times. Please try again.</p>
          <button type="button" className="btn btn-secondary" onClick={props.onRetry}>
            <Icon name="refresh" size={18} />
            Try again
          </button>
        </div>
      ) : !anyOpen ? (
        <div className="state-message">
          <p className="state-title">There are no free times in the next {site.bookingWindowDays} days.</p>
          <p>
            {phone ? (
              <>
                Call <a href={telHref(phone)}>{phone}</a> and we’ll find you a time.
              </>
            ) : (
              'Please call the clinic and we’ll find you a time.'
            )}
          </p>
        </div>
      ) : (
        <>
          <div className="day-picker">
            <div className="day-picker-head">
              <p className="field-label" id="day-label">
                Date
              </p>
              <div className="day-scroll-btns">
                <button type="button" className="icon-btn" aria-label="Earlier dates" onClick={() => scrollStrip(-1)}>
                  <Icon name="chevronLeft" />
                </button>
                <button type="button" className="icon-btn" aria-label="Later dates" onClick={() => scrollStrip(1)}>
                  <Icon name="chevronRight" />
                </button>
              </div>
            </div>
            <div className="day-strip" ref={stripRef} role="group" aria-labelledby="day-label">
              {days.map((d) => {
                const parts = dayParts(d.date);
                const disabled = d.status !== 'open';
                const selected = d.date === date;
                return (
                  <button
                    key={d.date}
                    type="button"
                    className="day-btn"
                    aria-pressed={selected}
                    disabled={disabled}
                    aria-label={`${formatDateLong(d.date)}${disabled ? `, ${DAY_STATUS_LABEL[d.status]}` : ''}`}
                    onClick={() => props.onDate(d.date)}
                  >
                    <span className="day-week">{parts.weekday}</span>
                    <span className="day-num tnum">{parts.day}</span>
                    <span className="day-month">{disabled ? DAY_STATUS_LABEL[d.status] : parts.month}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {day ? (
            <div className="time-picker">
              <p className="field-label">
                Times on <span className="nowrap">{formatDateLong(day.date)}</span>
              </p>
              {groups.map((g) => (
                <div key={g.label} className="time-group" role="group" aria-label={g.label}>
                  <p className="time-group-label">{g.label}</p>
                  <div className="time-grid">
                    {g.slots.map((s) => {
                      const key = timeOfDayOf(s.start);
                      return (
                        <button
                          key={key}
                          type="button"
                          className="time-btn tnum"
                          aria-pressed={key === startKey}
                          onClick={() => props.onTime(key)}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </>
      )}

      <div className="step-actions">
        <button type="button" className="btn btn-ghost" onClick={props.onBack}>
          <Icon name="chevronLeft" size={18} />
          Back
        </button>
        <button type="button" className="btn btn-primary btn-lg" disabled={!canContinue} onClick={props.onNext}>
          Continue to your details
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 3: details

interface StepDetailsProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  details: Details;
  errors: FieldErrors;
  submitting: boolean;
  submitError: string | null;
  onChange: (key: keyof Details, value: string) => void;
  onBack: () => void;
  onSubmit: (e: FormEvent) => void;
}

function StepDetails({ headingRef, details, errors, submitting, submitError, onChange, onBack, onSubmit }: StepDetailsProps) {
  const field = (
    key: keyof Details,
    label: string,
    input: { type?: string; autoComplete?: string; inputMode?: 'email' | 'tel' | 'text' },
    hint?: string,
  ) => {
    const id = `bk-${key}`;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = [hint ? hintId : null, errors[key] ? errorId : null].filter(Boolean).join(' ') || undefined;
    return (
      <div className="field" data-invalid={!!errors[key] || undefined}>
        <label htmlFor={id}>{label}</label>
        {hint ? (
          <p className="field-hint" id={hintId}>
            {hint}
          </p>
        ) : null}
        <input
          id={id}
          name={key}
          type={input.type ?? 'text'}
          autoComplete={input.autoComplete}
          inputMode={input.inputMode}
          value={details[key]}
          aria-invalid={!!errors[key] || undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(key, e.target.value)}
        />
        {errors[key] ? (
          <p className="field-error" id={errorId}>
            {errors[key]}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <h3 className="step-title" ref={headingRef} tabIndex={-1}>
        Your details
      </h3>
      <p className="step-hint">We use these only to confirm your appointment.</p>

      <div className="form-grid">
        {field('full_name', 'Full name', { autoComplete: 'name' })}
        {field('phone', 'Phone', { type: 'tel', autoComplete: 'tel', inputMode: 'tel' })}
        <div className="form-span">{field('email', 'Email', { type: 'email', autoComplete: 'email', inputMode: 'email' })}</div>
        <div className="form-span field" data-invalid={!!errors.notes || undefined}>
          <label htmlFor="bk-notes">
            Notes <span className="optional">(optional)</span>
          </label>
          <p className="field-hint" id="bk-notes-hint">
            Anything the dentist should know, such as pain, sensitivity or feeling nervous.
          </p>
          <textarea
            id="bk-notes"
            name="notes"
            rows={4}
            value={details.notes}
            maxLength={1000}
            aria-invalid={!!errors.notes || undefined}
            aria-describedby={`bk-notes-hint${errors.notes ? ' bk-notes-error' : ''}`}
            onChange={(e) => onChange('notes', e.target.value)}
          />
          {errors.notes ? (
            <p className="field-error" id="bk-notes-error">
              {errors.notes}
            </p>
          ) : null}
        </div>
      </div>

      {submitError ? (
        <p className="inline-alert" role="alert">
          {submitError}
        </p>
      ) : null}

      <div className="step-actions">
        <button type="button" className="btn btn-ghost" onClick={onBack} disabled={submitting}>
          <Icon name="chevronLeft" size={18} />
          Back
        </button>
        <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
          {submitting ? (
            <>
              <Spinner size={18} />
              Sending request…
            </>
          ) : (
            'Send booking request'
          )}
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Step 4: request received (pending until the clinic confirms)

function StepReceived({
  headingRef,
  received,
  phone,
  onStartOver,
}: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  received: Received;
  phone: string | null;
  onStartOver: () => void;
}) {
  const { service, date, slot, details } = received;
  return (
    <div className="received">
      <div role="status">
        <span className="received-icon" aria-hidden="true">
          <Icon name="check" size={28} />
        </span>
        <h3 className="step-title received-title" ref={headingRef} tabIndex={-1}>
          Booking request received
        </h3>
        <p className="received-lead">
          Thank you, {details.full_name.trim().split(/\s+/)[0]}. Your appointment is <strong>pending</strong> until the
          clinic confirms it. We’ll confirm by email or phone.
        </p>
      </div>
      <dl className="received-summary">
        <div>
          <dt>Treatment</dt>
          <dd>{service.name}</dd>
        </div>
        <div>
          <dt>Date</dt>
          <dd>{formatDateLong(date)}</dd>
        </div>
        <div>
          <dt>Time</dt>
          <dd className="tnum">
            {slot.label} – {formatWallTime(slot.end)}
          </dd>
        </div>
        <div>
          <dt>Length and price</dt>
          <dd className="tnum">
            {formatDuration(service.duration_minutes)}, {formatPrice(service.price)}
          </dd>
        </div>
        <div>
          <dt>We’ll contact you at</dt>
          <dd>
            {details.email.trim()}
            <br />
            <span className="tnum">{details.phone.trim()}</span>
          </dd>
        </div>
      </dl>
      <p className="received-note">
        {phone ? (
          <>
            Need to change something? Call <a href={telHref(phone)}>{phone}</a>.
          </>
        ) : (
          'Need to change something? Call the clinic.'
        )}
      </p>
      <button type="button" className="btn btn-secondary" onClick={onStartOver}>
        Request another appointment
      </button>
    </div>
  );
}
