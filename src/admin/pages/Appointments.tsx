import { Fragment, useMemo, useState, type FormEvent } from 'react';
import { displayTime, readTime, formatDateShort, isCalendarDate, minutesToTime, timeToMinutes } from '../../lib/time';
import { formatDuration, telHref } from '../../lib/format';
import { APPOINTMENT_STATUSES, type Appointment, type AppointmentStatus } from '../../lib/types';
import { useAdminData } from '../AdminData';
import { useAppointments } from '../useAppointments';
import { sortForDashboard, updateStatus, updateTime } from '../appointmentActions';
import { useToast } from '../ui/Toast';
import { ConfirmDialog, Drawer } from '../ui/Dialog';
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader, STATUS_LABEL, StatusBadge } from '../ui/parts';
import { Icon } from '../../components/ui/Icon';
import { ShareLink } from '../ShareLink';

type Filter = 'all' | AppointmentStatus;

export function AppointmentsPage() {
  const { today, services } = useAdminData();
  const { list, status, error, reload, replace } = useAppointments();
  const toast = useToast();

  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [toCancel, setToCancel] = useState<Appointment | null>(null);
  const [editing, setEditing] = useState<Appointment | null>(null);

  const service = (id: string) => services.find((s) => s.id === id) ?? null;

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: list.length, pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
    for (const a of list) c[a.status] += 1;
    return c;
  }, [list]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    return sortForDashboard(list, today).filter((a) => {
      if (filter !== 'all' && a.status !== filter) return false;
      if (!q) return true;
      return (
        a.full_name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        (qDigits.length >= 3 && a.phone.replace(/\D/g, '').includes(qDigits))
      );
    });
  }, [list, today, filter, query]);

  const firstPastIndex = rows.findIndex((a) => a.appointment_date < today);

  const changeStatus = async (a: Appointment, to: AppointmentStatus) => {
    setSavingId(a.id);
    const result = await updateStatus(a.id, to);
    setSavingId(null);
    if (result.ok) {
      replace(result.row);
      toast.success(`Status changed to ${STATUS_LABEL[to]} for ${a.full_name}`);
    } else {
      toast.error(result.message);
    }
  };

  const onSelectStatus = (a: Appointment, to: AppointmentStatus) => {
    if (to === a.status) return;
    if (to === 'cancelled') setToCancel(a);
    else void changeStatus(a, to);
  };

  return (
    <div className="admin-page">
      <PageHeader
        title="Appointments"
        lead="New requests arrive as pending. Only you can confirm them. Upcoming visits are listed first."
      />

      {status === 'loading' ? (
        <LoadingBlock label="Loading appointments" />
      ) : status === 'error' ? (
        <ErrorBlock message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyBlock title="No requests yet. Share your booking page link.">
          <ShareLink />
        </EmptyBlock>
      ) : (
        <>
          <div className="toolbar">
            <div className="segmented" role="group" aria-label="Filter by status">
              {(['all', ...APPOINTMENT_STATUSES] as Filter[]).map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {f === 'all' ? 'All' : STATUS_LABEL[f]}
                  <span className="seg-count tnum">{counts[f]}</span>
                </button>
              ))}
            </div>
            <div className="field search-field">
              <label htmlFor="appt-search">Search by name, email or phone</label>
              <div className="search-wrap">
                <Icon name="search" size={18} />
                <input
                  id="appt-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoComplete="off"
                />
              </div>
            </div>
          </div>

          <p className="sr-only" role="status">
            {rows.length} {rows.length === 1 ? 'appointment' : 'appointments'} shown
          </p>

          {rows.length === 0 ? (
            <EmptyBlock title="No appointments match.">
              <p className="muted">Try another status or clear the search.</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setFilter('all');
                  setQuery('');
                }}
              >
                Show all appointments
              </button>
            </EmptyBlock>
          ) : (
            <div className="table-wrap panel">
              <table className="data-table appt-table">
                <thead>
                  <tr>
                    <th scope="col">Patient</th>
                    <th scope="col">Treatment</th>
                    <th scope="col">Date and time</th>
                    <th scope="col">Status</th>
                    <th scope="col">Notes</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a, i) => {
                    const s = service(a.service_id);
                    const saving = savingId === a.id;
                    return (
                      <Fragment key={a.id}>
                        {i === firstPastIndex ? (
                          <tr className="divider-row">
                            <th colSpan={6} scope="colgroup">
                              Past appointments
                            </th>
                          </tr>
                        ) : null}
                        <tr data-past={a.appointment_date < today || undefined}>
                          <td data-label="Patient">
                            <p className="cell-strong">{a.full_name}</p>
                            <p className="cell-sub">
                              <a href={`mailto:${a.email}`}>{a.email}</a>
                              <br />
                              <a className="tnum" href={telHref(a.phone)}>
                                {a.phone}
                              </a>
                            </p>
                          </td>
                          <td data-label="Treatment">
                            <p>{s?.name ?? 'Service removed'}</p>
                            {s ? <p className="cell-sub tnum">{formatDuration(s.duration_minutes)}</p> : null}
                          </td>
                          <td data-label="Date and time">
                            <p className="nowrap">{formatDateShort(a.appointment_date)}</p>
                            <p className="cell-sub tnum">
                              {readTime(a.start_time)} – {readTime(a.end_time)}
                              {a.appointment_date === today ? <span className="today-chip">Today</span> : null}
                            </p>
                          </td>
                          <td data-label="Status">
                            <div className="status-cell">
                              <StatusBadge status={a.status} />
                              <label className="sr-only" htmlFor={`status-${a.id}`}>
                                Change status for {a.full_name}
                              </label>
                              <select
                                id={`status-${a.id}`}
                                className="input status-select"
                                value={a.status}
                                disabled={saving}
                                onChange={(e) => onSelectStatus(a, e.target.value as AppointmentStatus)}
                              >
                                {APPOINTMENT_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {STATUS_LABEL[st]}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>
                          <td data-label="Notes">
                            {a.notes ? <p className="cell-notes">{a.notes}</p> : <p className="cell-sub">None</p>}
                          </td>
                          <td data-label="Actions" className="cell-actions">
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              disabled={saving || a.status === 'cancelled'}
                              onClick={() => setEditing(a)}
                            >
                              <Icon name="edit" size={16} />
                              Change time<span className="sr-only"> for {a.full_name}</span>
                            </button>
                          </td>
                        </tr>
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!toCancel}
        title="Cancel this booking?"
        body={
          toCancel ? (
            <p>
              {toCancel.full_name} on {formatDateShort(toCancel.appointment_date)} at {readTime(toCancel.start_time)}.
              The time becomes free for other patients. No message is sent, so let the patient know yourself.
            </p>
          ) : null
        }
        confirmLabel="Cancel booking"
        busy={!!toCancel && savingId === toCancel.id}
        onCancel={() => setToCancel(null)}
        onConfirm={async () => {
          if (!toCancel) return;
          await changeStatus(toCancel, 'cancelled');
          setToCancel(null);
        }}
      />

      <RescheduleDrawer
        appointment={editing}
        durationMinutes={editing ? (service(editing.service_id)?.duration_minutes ?? null) : null}
        onClose={() => setEditing(null)}
        onSaved={(row) => {
          replace(row);
          setEditing(null);
          toast.success(`Time changed for ${row.full_name}`);
        }}
      />
    </div>
  );
}

function RescheduleDrawer({
  appointment,
  durationMinutes,
  onClose,
  onSaved,
}: {
  appointment: Appointment | null;
  durationMinutes: number | null;
  onClose: () => void;
  onSaved: (row: Appointment) => void;
}) {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [errors, setErrors] = useState<{ date?: string; time?: string }>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [openedFor, setOpenedFor] = useState<string | null>(null);

  if (appointment && openedFor !== appointment.id) {
    setOpenedFor(appointment.id);
    setDate(appointment.appointment_date);
    setTime(displayTime(appointment.start_time));
    setErrors({});
    setFormError(null);
  }
  if (!appointment && openedFor !== null) setOpenedFor(null);

  const length = durationMinutes ?? (appointment ? (timeToMinutes(appointment.end_time) ?? 0) - (timeToMinutes(appointment.start_time) ?? 0) : 30);
  const startMin = timeToMinutes(time);
  const endLabel = startMin !== null && startMin + length < 24 * 60 ? readTime(minutesToTime(startMin + length)) : null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!appointment) return;
    const next: typeof errors = {};
    if (!isCalendarDate(date)) next.date = 'Choose a date.';
    if (startMin === null) next.time = 'Enter a start time, like 09:30.';
    else if (!endLabel) next.time = 'This booking would run past midnight. Choose an earlier time.';
    setErrors(next);
    if (next.date) return document.getElementById('rs-date')?.focus();
    if (next.time) return document.getElementById('rs-time')?.focus();

    setSaving(true);
    setFormError(null);
    const result = await updateTime(
      appointment.id,
      date,
      minutesToTime(startMin as number),
      minutesToTime((startMin as number) + length),
    );
    setSaving(false);
    if (result.ok) onSaved(result.row);
    else setFormError(result.message);
  };

  return (
    <Drawer
      open={!!appointment}
      title="Change appointment time"
      description={appointment ? `${appointment.full_name}, currently ${formatDateShort(appointment.appointment_date)} at ${readTime(appointment.start_time)}` : undefined}
      onClose={onClose}
      onSubmit={submit}
      submitLabel="Save new time"
      saving={saving}
      error={formError}
    >
      <div className="field" data-invalid={!!errors.date || undefined}>
        <label htmlFor="rs-date">Date</label>
        <input
          id="rs-date"
          type="date"
          value={date}
          aria-invalid={!!errors.date || undefined}
          aria-describedby={errors.date ? 'rs-date-error' : undefined}
          onChange={(e) => setDate(e.target.value)}
        />
        {errors.date ? (
          <p className="field-error" id="rs-date-error">
            {errors.date}
          </p>
        ) : null}
      </div>
      <div className="field" data-invalid={!!errors.time || undefined}>
        <label htmlFor="rs-time">Start time</label>
        <p className="field-hint" id="rs-time-hint">
          {endLabel
            ? `Ends at ${endLabel} (${formatDuration(length)}).`
            : `The visit lasts ${formatDuration(length)}.`}
        </p>
        <input
          id="rs-time"
          type="time"
          step={300}
          value={time}
          aria-invalid={!!errors.time || undefined}
          aria-describedby={`rs-time-hint${errors.time ? ' rs-time-error' : ''}`}
          onChange={(e) => setTime(e.target.value)}
        />
        {errors.time ? (
          <p className="field-error" id="rs-time-error">
            {errors.time}
          </p>
        ) : null}
      </div>
      <p className="muted small">
        Opening hours don’t limit changes you make here. The patient isn’t told automatically, so let them know.
      </p>
    </Drawer>
  );
}
