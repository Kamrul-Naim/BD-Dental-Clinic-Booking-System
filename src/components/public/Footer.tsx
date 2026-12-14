import { photoCredits } from '../../config/images';
import { demoMode, dentist, faqs, isShown, reviews, smileCases } from '../../config/clinic';
import { site } from '../../config/site';
import { Icon } from '../ui/Icon';
import { telHref } from '../../lib/format';
import { Link } from '../../lib/router';
import type { PublicState } from './usePublicData';
import { todayHours } from './clinicInfo';

export function Footer({ state, clinicName }: { state: PublicState; clinicName: string }) {
  const settings = state.status === 'ready' ? state.data.settings : null;
  const phone = settings?.clinic_phone?.trim() || null;
  const today = todayHours(state);
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="wrap footer-cta">
        <div>
          <h2 className="footer-cta-title">Ready when you are.</h2>
          <p className="footer-cta-lead">
            Choose a free time online in about a minute
            {phone ? ', or call and talk to a person' : ''}.
          </p>
        </div>
        <div className="footer-cta-actions">
          <a className="btn btn-light btn-lg" href="#book">
            Book your appointment
          </a>
          {phone ? (
            <a className="btn btn-glass btn-lg tnum" href={telHref(phone)}>
              <Icon name="phone" size={18} />
              {phone}
            </a>
          ) : null}
        </div>
      </div>

      <div className="wrap footer-grid">
        <div className="footer-brand">
          <p className="brand">
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-name">{clinicName}</span>
          </p>
          <p className="footer-muted">{site.hero.title}.</p>
        </div>

        <div>
          <h2 className="footer-title">Visit</h2>
          <ul className="footer-list">
            {settings?.clinic_address ? <li>{settings.clinic_address}</li> : null}
            {today ? <li className="tnum">{today.text}</li> : null}
            <li>
              <a href="#visit">Map and opening hours</a>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="footer-title">Contact</h2>
          <ul className="footer-list">
            {phone ? (
              <li>
                <a className="tnum" href={telHref(phone)}>
                  {phone}
                </a>
              </li>
            ) : null}
            {settings?.clinic_email ? (
              <li>
                <a href={`mailto:${settings.clinic_email}`}>{settings.clinic_email}</a>
              </li>
            ) : null}
            {!phone && !settings?.clinic_email ? <li className="footer-muted">Contact details coming soon</li> : null}
          </ul>
        </div>

        <div>
          <h2 className="footer-title">On this page</h2>
          <ul className="footer-list">
            <li>
              <a href="#studio">The studio</a>
            </li>
            {isShown(dentist) ? (
              <li>
                <a href="#dentist">Your dentist</a>
              </li>
            ) : null}
            <li>
              <a href="#services">Treatments and prices</a>
            </li>
            {smileCases.some(isShown) ? (
              <li>
                <a href="#gallery">Smile gallery</a>
              </li>
            ) : null}
            {reviews.some(isShown) ? (
              <li>
                <a href="#reviews">Reviews</a>
              </li>
            ) : null}
            {faqs.some(isShown) ? (
              <li>
                <a href="#faq">Questions</a>
              </li>
            ) : null}
            <li>
              <a href="#book">Book your appointment</a>
            </li>
          </ul>
        </div>
      </div>

      <div className="wrap footer-legal">
        <p>
          © {year} {clinicName}
          {demoMode ? <span className="demo-note">. Demo website: the dentist, rating, reviews and smile gallery are examples.</span> : null}
        </p>
        <details className="credits">
          <summary>Photo credits</summary>
          <ul>
            {photoCredits.map((c) => (
              <li key={c.page}>
                <a href={c.page} target="_blank" rel="noreferrer">
                  {c.title}
                </a>{' '}
                by {c.by},{' '}
                <a href={c.licenceUrl} target="_blank" rel="noreferrer">
                  {c.licence}
                </a>
                , via Wikimedia Commons
              </li>
            ))}
          </ul>
        </details>
        <Link className="staff-link" to="/admin">
          Staff sign-in
        </Link>
      </div>
    </footer>
  );
}
