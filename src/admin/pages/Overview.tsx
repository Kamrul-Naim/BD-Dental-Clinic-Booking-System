import { useMemo, useState } from 'react';
import { Link } from '../../lib/router';
import { readTime, formatDateShort } from '../../lib/time';
import type { Appointment, AppointmentStatus } from '../../lib/types';
import { useAdminData } from '../AdminData';
import { useAppointments } from '../useAppointments';
import { sortForDashboard, updateStatus } from '../appointmentActions';
import { useToast } from '../ui/Toast';
import { ConfirmDialog } from '../ui/Dialog';
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader, STATUS_LABEL, StatusBadge } from '../ui/parts';
import { SetupHints } from '../SetupHints';
import { ShareLink } from '../ShareLink';

export function Overview() {
  const { today, services, settings } = useAdminData();
  const { list, status, error, reload, replace } = useAppointments();
  const toast = useToast();
  const [savingId, setSavingId] = useState<string | null>(null);
  const [toCancel, setToCancel] = useState<Appointment | null>(null);

  const serviceName = (id: string) => services.find((s) => s.id === id)?.name ?? 'Service removed';

  const stats = useMemo(() => {
    const upcoming = list.filter(
      (a) => a.appointment_date >= today && (a.status === 'pending' || a.status === 'confirmed'),
    );
    return {
      upcoming: upcoming.length,
      pending: list.filter((a) => a.status === 'pending' && a.appointment_date >= today).length,
      completed: list.filter((a) => a.status === 'completed').length,
      activeServices: services.filter((s) => s.is_active).length,
      todayCount: upcoming.filter((a) => a.appointment_date === today).length,
    };
  }, [list, today, services]);

  const sorted = useMemo(() => sortForDashboard(list, today), [list, today]);
  const waiting = sorted.filter((a) => a.status === 'pending' && a.appointment_date >= today).slice(0, 6);
  const next = sorted.filter((a) => a.status === 'confirmed' && a.appointment_date >= today).slice(0, 6);

  const change = async (a: Appointment, to: AppointmentStatus) => {
    setSavingId(a.id);
    const result = await updateStatus(a.id, to);
    setSavingId(null);
    if (result.ok) {
      replace(result.row);
      toast.success(`${a.full_name}: ${STATUS_LABEL[to].toLowerCase()}`);
    } else {
      toast.error(result.message);
    }
  };

  const greeting = settings?.clinic_name ? `Here’s what’s happening at ${settings.clinic_name}.` : undefined;

  return (
    <div className="admin-page">
      <PageHeader title="Overview" lead={greeting} />
      <SetupHints />

      {status === 'loading' ? (
        <>
          <div className="metric-grid" aria-hidden="true">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="metric skeleton" style={{ height: 112 }} />
            ))}
          </div>
          <LoadingBlock label="Loading appointments" />
        </>
      ) : status === 'error' ? (
        <ErrorBlock message={error} onRetry={reload} />
      ) : (
        <>
          <dl className="metric-grid">
            <div className="metric">
              <dt>Upcoming</dt>
              <dd className="tnum">{stats.upcoming}</dd>
              <p className="metric-note">{stats.todayCount ? `${stats.todayCount} today` : 'None today'}</p>
            </div>
            <div className="metric" data-accent={stats.pending > 0 || undefined}>
              <dt>Pending requests</dt>
              <dd className="tnum">{stats.pending}</dd>
              <p className="metric-note">{stats.pending ? 'Waiting for your reply' : 'All answered'}</p>
            </div>
            <div className="metric">
              <dt>Completed</dt>
              <dd className="tnum">{stats.completed}</dd>
              <p className="metric-note">All time</p>
            </div>
            <div className="metric">
              <dt>Active services</dt>
              <dd className="tnum">{stats.activeServices}</dd>
              <p className="metric-note">
                <Link to="/admin/services">Manage services</Link>
              </p>
            </div>
          </dl>

          {list.length === 0 ? (
            <EmptyBlock title="No requests yet. Share your booking page link.">
              <ShareLink />
            </EmptyBlock>
          ) : (
            <div className="overview-cols">
              <section className="panel" aria-labelledby="waiting-title">
                <div className="panel-head">
                  <h2 id="waiting-title">Requests waiting for you</h2>
                  <Link to="/admin/appointments">See all</Link>
                </div>
                {waiting.length === 0 ? (
                  <p className="panel-empty">Nothing to answer. New requests appear here as pending.</p>
                ) : (
                  <ul className="mini-list">
                    {waiting.map((a) => (
                      <li key={a.id}>
                        <div className="mini-main">
                          <p className="mini-name">{a.full_name}</p>
                          <p className="mini-meta">
                            {serviceName(a.service_id)}
                            <br />
                            <span className="tnum">
                              {formatDateShort(a.appointment_date)}, {readTime(a.start_time)} – 
                              {readTime(a.end_time)}
                            </span>
                          </p>
                        </div>
                        <div className="mini-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={savingId === a.id}
                            onClick={() => void change(a, 'confirmed')}
                          >
                            Confirm<span className="sr-only"> {a.full_name}</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={savingId === a.id}
                            onClick={() => setToCancel(a)}
                          >
                            Cancel<span className="sr-only"> {a.full_name}</span>
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="panel" aria-labelledby="next-title">
                <div className="panel-head">
                  <h2 id="next-title">Coming up</h2>
                  <Link to="/admin/appointments">See all</Link>
                </div>
                {next.length === 0 ? (
                  <p className="panel-empty">No confirmed appointments ahead yet.</p>
                ) : (
                  <ul className="mini-list">
                    {next.map((a) => (
                      <li key={a.id}>
                        <div className="mini-when tnum">
                          <span>{formatDateShort(a.appointment_date).replace(/ \d{4}$/, '')}</span>
                          <strong>{readTime(a.start_time)}</strong>
                        </div>
                        <div className="mini-main">
                          <p className="mini-name">{a.full_name}</p>
                          <p className="mini-meta">{serviceName(a.service_id)}</p>
                        </div>
                        <StatusBadge status={a.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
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
              {toCancel.full_name}, {serviceName(toCancel.service_id)} on {formatDateShort(toCancel.appointment_date)} at{' '}
              {readTime(toCancel.start_time)}. The time becomes free for other patients. Let the patient know
              yourself; no message is sent.
            </p>
          ) : null
        }
        confirmLabel="Cancel booking"
        busy={!!toCancel && savingId === toCancel.id}
        onCancel={() => setToCancel(null)}
        onConfirm={async () => {
          if (!toCancel) return;
          await change(toCancel, 'cancelled');
          setToCancel(null);
        }}
      />
    </div>
  );
}
