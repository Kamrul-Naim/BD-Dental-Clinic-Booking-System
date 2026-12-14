import { site } from '../../config/site';
import { images } from '../../config/images';
import { dentist, isShown } from '../../config/clinic';
import { Photo } from '../ui/Photo';
import { Icon } from '../ui/Icon';
import { SampleTag } from './clinicInfo';

export function Dentist() {
  if (!isShown(dentist)) return null;

  return (
    <section id="dentist" className="section dentist" aria-labelledby="dentist-title">
      <div className="wrap dentist-grid">
        <div className="dentist-media">
          <div className="dentist-frame">
            <Photo image={images.dentist} sizes="(min-width: 1000px) 40vw, 100vw" className="dentist-photo" />
          </div>
          {dentist.facts.length ? (
            <dl className="dentist-facts">
              {dentist.facts.map((f) => (
                <div key={f.label}>
                  <dt className="tnum">{f.value}</dt>
                  <dd>{f.label}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>

        <div className="dentist-body">
          <p className="section-kicker">
            {site.dentist.title}
            {dentist.sample ? <SampleTag /> : null}
          </p>
          <h2 id="dentist-title">{dentist.name}</h2>
          <p className="dentist-role">{dentist.role}</p>

          <div className="dentist-bio">
            {dentist.bio.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>

          {dentist.quote ? (
            <figure className="dentist-quote">
              <blockquote>
                <p>{dentist.quote}</p>
              </blockquote>
              <figcaption>{dentist.name}</figcaption>
            </figure>
          ) : null}

          {dentist.qualifications.length ? (
            <ul className="qualifications" aria-label="Qualifications">
              {dentist.qualifications.map((q) => (
                <li key={q}>
                  <Icon name="shield" size={18} />
                  {q}
                </li>
              ))}
            </ul>
          ) : null}

          <a className="btn btn-dark btn-lg" href="#book">
            Book with {dentist.name}
          </a>
        </div>
      </div>
    </section>
  );
}
