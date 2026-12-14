import { site } from '../../config/site';
import { serviceImages } from '../../config/images';
import { Photo } from '../ui/Photo';
import { Icon } from '../ui/Icon';
import { formatDuration, formatPrice } from '../../lib/format';
import type { PublicState } from './usePublicData';
import { StateMessage } from './StateMessage';

interface Props {
  state: PublicState;
  onRetry: () => void;
  onBook: (serviceId: string) => void;
}

export function Services({ state, onRetry, onBook }: Props) {
  const services = state.status === 'ready' ? state.data.services : [];
  const photos = serviceImages(services.map((s) => s.name));

  return (
    <section id="services" className="section services" aria-labelledby="services-title">
      <div className="wrap">
        <header className="section-head section-head-split">
          <h2 id="services-title">{site.services.title}</h2>
          <p className="section-lead">{site.services.lead}</p>
        </header>

        {state.status === 'loading' ? (
          <ul className="service-grid" aria-busy="true" aria-label="Loading treatments">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="service-card">
                <div className="skeleton service-skeleton-photo" />
                <div className="service-card-body">
                  <div className="skeleton skeleton-line" style={{ width: '60%', height: '1.4rem' }} />
                  <div className="skeleton skeleton-line" style={{ width: '90%' }} />
                  <div className="skeleton skeleton-line" style={{ width: '40%' }} />
                </div>
              </li>
            ))}
          </ul>
        ) : state.status === 'not-set-up' ? (
          <StateMessage
            title="Treatments will appear here soon."
            owner="Run the Full Setup SQL from the guide in the Supabase SQL Editor."
          />
        ) : state.status === 'error' ? (
          <StateMessage
            title="We couldn’t load the treatments."
            body={state.message}
            action={{ label: 'Try again', onClick: onRetry }}
            alert
          />
        ) : services.length === 0 ? (
          <StateMessage
            title="No treatments are listed yet."
            body={
              state.data.settings?.clinic_phone
                ? `Call ${state.data.settings.clinic_phone} to book a visit.`
                : 'Please call the clinic to book a visit.'
            }
            owner="Add your first service in the dashboard under Services."
          />
        ) : (
          <ul className="service-grid">
            {services.map((s, i) => (
              <li key={s.id} className="service-card">
                <Photo
                  image={photos[i]}
                  sizes="(min-width: 1100px) 380px, (min-width: 700px) 50vw, 100vw"
                  className="service-photo"
                />
                <div className="service-card-body">
                  <div className="service-top">
                    <h3 className="service-name">{s.name}</h3>
                    <p className="service-price tnum">{formatPrice(s.price)}</p>
                  </div>
                  <p className="service-duration tnum">
                    <Icon name="clock" size={16} />
                    {formatDuration(s.duration_minutes)}
                  </p>
                  {s.description ? <p className="service-desc">{s.description}</p> : null}
                  <button
                    type="button"
                    className="service-book"
                    aria-label={`Book this treatment: ${s.name}`}
                    onClick={() => onBook(s.id)}
                  >
                    Book this treatment
                    <Icon name="arrowRight" size={18} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
