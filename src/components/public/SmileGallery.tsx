import { useState, type CSSProperties } from 'react';
import { site } from '../../config/site';
import { isShown, smileCases, type SmileCase } from '../../config/clinic';
import { Icon } from '../ui/Icon';
import { SampleTag } from './clinicInfo';
import type { PublicState } from './usePublicData';
import type { Preselect } from './PublicSite';

/** Before and after in one frame: drag (or use the arrow keys) to move the line. */
function BeforeAfter({ item }: { item: SmileCase }) {
  const [pos, setPos] = useState(50);
  return (
    <div className="ba" style={{ '--pos': `${pos}%`, aspectRatio: `${item.width} / ${item.height}` } as CSSProperties}>
      <img className="ba-img" src={item.after.src} alt={item.after.alt} width={item.width} height={item.height} loading="lazy" decoding="async" />
      <div className="ba-before">
        <img className="ba-img" src={item.before.src} alt={item.before.alt} width={item.width} height={item.height} loading="lazy" decoding="async" />
      </div>
      <span className="ba-tag ba-tag-before" aria-hidden="true">
        Before
      </span>
      <span className="ba-tag ba-tag-after" aria-hidden="true">
        After
      </span>
      <input
        className="ba-range"
        type="range"
        min={0}
        max={100}
        step={1}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label={`Compare before and after: ${item.treatment}`}
        aria-valuetext={`${pos}% before shown`}
      />
      <div className="ba-handle" aria-hidden="true">
        <span className="ba-knob">
          <Icon name="chevronLeft" size={16} />
          <Icon name="chevronRight" size={16} />
        </span>
      </div>
    </div>
  );
}

interface Props {
  state: PublicState;
  onBook: (choice: Omit<Preselect, 'nonce'>) => void;
}

export function SmileGallery({ state, onBook }: Props) {
  const cases = smileCases.filter(isShown);
  if (!cases.length) return null;

  const services = state.status === 'ready' ? state.data.services : [];
  const cosmetic = services.find((s) => /cosmetic|smile|veneer/i.test(s.name)) ?? null;

  return (
    <section id="gallery" className="section gallery" aria-labelledby="gallery-title">
      <div className="wrap">
        <header className="section-head section-head-split">
          <div>
            <p className="section-kicker">Before and after</p>
            <h2 id="gallery-title">{site.gallery.title}</h2>
          </div>
          <p className="section-lead">{site.gallery.lead}</p>
        </header>

        <div className="gallery-grid" data-count={cases.length}>
          {cases.map((c) => (
            <article key={c.treatment} className="smile-case">
              <BeforeAfter item={c} />
              <div className="smile-case-body">
                <h3>
                  {c.treatment}
                  {c.sample ? <SampleTag /> : null}
                </h3>
                <p>{c.summary}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="gallery-cta">
          <p>Wondering what is possible for your smile? Talk it through first, with no obligation to go ahead.</p>
          {cosmetic ? (
            <button type="button" className="btn btn-accent btn-lg" onClick={() => onBook({ serviceId: cosmetic.id })}>
              Book a {cosmetic.name.toLowerCase()}
            </button>
          ) : (
            <a className="btn btn-accent btn-lg" href="#book">
              Book a consultation
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
