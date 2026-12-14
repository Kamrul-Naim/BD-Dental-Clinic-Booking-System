import { site } from '../../config/site';
import { map } from '../../config/clinic';
import { Icon } from '../ui/Icon';
import { telHref } from '../../lib/format';
import { WEEKDAY_NAMES, readTimeRange, isValidTimeZone, todayIn, weekdayOf } from '../../lib/time';
import type { PublicState } from './usePublicData';
import { orderedWeek, todayHours } from './clinicInfo';

/** What the map searches for: an exact pin, a chosen search, or the address without the house part. */
function mapQuery(address: string | null): string {
  if (map.lat !== null && map.lng !== null) return `${map.lat},${map.lng}`;
  if (map.query.trim()) return map.query.trim();
  if (!address) return '';
  const parts = address.split(',').map((p) => p.trim()).filter(Boolean);
  const unit = /^(house|holding|flat|apt|apartment|plot|level|floor|suite|shop|unit)\b|^#?\d+[a-z]?$/i;
  while (parts.length > 2 && unit.test(parts[0])) parts.shift();
  return parts.join(', ');
}

export function VisitBand({ state, clinicName }: { state: PublicState; clinicName: string }) {
  const data = state.status === 'ready' ? state.data : null;
  const settings = data?.settings ?? null;
  const address = settings?.clinic_address?.trim() || null;
  const todayWeekday =
    settings && isValidTimeZone(settings.time_zone) ? weekdayOf(todayIn(settings.time_zone)) : null;
  const today = todayHours(state);

  const query = mapQuery(address);
  const embed = query
    ? `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=${map.zoom}&output=embed`
    : null;
  const directions = query
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`
    : null;

  return (
    <section id="visit" className="section visit" aria-labelledby="visit-title">
      <div className="wrap visit-grid">
        <div className="visit-card">
          <h2 id="visit-title">{site.visit.title}</h2>

          {state.status === 'loading' ? (
            <div className="visit-lines" aria-busy="true">
              <div className="skeleton skeleton-line" style={{ width: '80%' }} />
              <div className="skeleton skeleton-line" style={{ width: '55%' }} />
              <div className="skeleton skeleton-line" style={{ width: '65%' }} />
            </div>
          ) : settings ? (
            <>
              <ul className="visit-lines">
                {address ? (
                  <li>
                    <Icon name="pin" />
                    <span>
                      <span className="sr-only">Address: </span>
                      {address}
                    </span>
                  </li>
                ) : null}
                {settings.clinic_phone ? (
                  <li>
                    <Icon name="phone" />
                    <a className="tnum" href={telHref(settings.clinic_phone)}>
                      <span className="sr-only">Phone: </span>
                      {settings.clinic_phone}
                    </a>
                  </li>
                ) : null}
                {settings.clinic_email ? (
                  <li>
                    <Icon name="mail" />
                    <a href={`mailto:${settings.clinic_email}`}>
                      <span className="sr-only">Email: </span>
                      {settings.clinic_email}
                    </a>
                  </li>
                ) : null}
              </ul>
              {directions ? (
                <div className="visit-actions">
                  <a className="btn btn-primary" href={directions} target="_blank" rel="noreferrer">
                    <Icon name="directions" size={18} />
                    Get directions
                  </a>
                  {settings.clinic_phone ? (
                    <a className="btn btn-secondary tnum" href={telHref(settings.clinic_phone)}>
                      <Icon name="phone" size={18} />
                      Call us
                    </a>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : (
            <p className="muted">Contact details will appear here once the clinic adds them.</p>
          )}

          <div className="visit-hours">
            <h3 id="hours-title">
              Opening hours
              {today ? (
                <span className="hours-status tnum" data-open={today.open || undefined}>
                  {today.open ? 'Open today' : 'Closed today'}
                </span>
              ) : null}
            </h3>
            {state.status === 'loading' ? (
              <div aria-busy="true">
                {Array.from({ length: 7 }, (_, i) => (
                  <div key={i} className="skeleton skeleton-line" style={{ width: '100%', marginBottom: 12 }} />
                ))}
              </div>
            ) : data && data.hours.length ? (
              <table className="hours-table" aria-labelledby="hours-title">
                <tbody>
                  {orderedWeek(data.hours).map(({ weekday, row }) => {
                    const isToday = weekday === todayWeekday;
                    return (
                      <tr key={weekday} data-today={isToday || undefined}>
                        <th scope="row">
                          {WEEKDAY_NAMES[weekday]}
                          {isToday ? <span className="today-tag">Today</span> : null}
                        </th>
                        <td className="tnum">
                          {row && row.is_open
                            ? readTimeRange(row.start_time, row.end_time)
                            : 'Closed'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="muted">Opening hours will appear here once the clinic adds them.</p>
            )}
          </div>
        </div>

        <div className="visit-map">
          {embed ? (
            <iframe
              title={`Map showing ${clinicName}`}
              src={embed}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          ) : (
            <div className="map-empty">
              <Icon name="pin" size={28} />
              <p>The map appears once the clinic address is added in Settings.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
