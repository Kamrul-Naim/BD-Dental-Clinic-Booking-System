import { site } from '../../config/site';
import { images } from '../../config/images';
import { Photo } from '../ui/Photo';

export function About() {
  return (
    <section id="about" className="section about" aria-labelledby="about-title">
      <div className="wrap about-grid">
        <div className="about-media">
          <Photo image={images.firstVisit} sizes="(min-width: 1000px) 50vw, 100vw" className="about-photo" />
        </div>
        <div className="about-body">
          <header className="section-head">
            <h2 id="about-title">{site.about.title}</h2>
            <p className="section-lead">{site.about.lead}</p>
          </header>
          <ol className="visit-steps">
            {site.about.steps.map((step, i) => (
              <li key={step.title}>
                <span className="step-num tnum" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
