import { site } from '../../config/site';
import { images } from '../../config/images';
import { Photo } from '../ui/Photo';
import { Icon, type IconName } from '../ui/Icon';

/** Who the studio is and how it works: a short story, three rooms, four standards. */
export function Studio({ clinicName }: { clinicName: string }) {
  return (
    <section id="studio" className="section studio" aria-labelledby="studio-title">
      <div className="wrap">
        <header className="studio-head">
          <div>
            <p className="section-kicker">{clinicName}</p>
            <h2 id="studio-title">{site.studio.title}</h2>
          </div>
          <div className="studio-intro">
            <p className="section-lead">{site.studio.lead}</p>
            <a className="btn btn-primary btn-lg" href="#book">
              Book your first visit
            </a>
          </div>
        </header>

        <div className="studio-mosaic">
          <Photo
            image={images.studioReception}
            sizes="(min-width: 1000px) 58vw, 100vw"
            className="studio-photo studio-photo-main"
          />
          <Photo image={images.studioRoom} sizes="(min-width: 1000px) 34vw, 50vw" className="studio-photo" />
          <Photo image={images.studioTray} sizes="(min-width: 1000px) 34vw, 50vw" className="studio-photo" />
        </div>

        <ul className="standards">
          {site.studio.standards.map((s) => (
            <li key={s.title}>
              <span className="standard-icon" aria-hidden="true">
                <Icon name={s.icon as IconName} size={22} />
              </span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
