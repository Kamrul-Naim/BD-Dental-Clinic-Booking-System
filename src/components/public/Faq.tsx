import { site } from '../../config/site';
import { faqs, isShown } from '../../config/clinic';
import { Icon } from '../ui/Icon';
import { telHref } from '../../lib/format';
import { fillTokens, SampleTag } from './clinicInfo';
import type { PublicState } from './usePublicData';

export function Faq({ state }: { state: PublicState }) {
  const shown = faqs.filter(isShown);
  if (!shown.length) return null;
  const phone = state.status === 'ready' ? state.data.settings?.clinic_phone?.trim() || null : null;

  return (
    <section id="faq" className="section faq" aria-labelledby="faq-title">
      <div className="wrap faq-grid">
        <div className="faq-head">
          <h2 id="faq-title">{site.faq.title}</h2>
          <p className="section-lead">{site.faq.lead}</p>
          {phone ? (
            <a className="btn btn-secondary btn-lg tnum" href={telHref(phone)}>
              <Icon name="phone" size={18} />
              Call {phone}
            </a>
          ) : null}
        </div>

        <div className="faq-list">
          {shown.map((f, i) => (
            <details key={f.question} className="faq-item" open={i === 0}>
              <summary>
                <span>
                  {f.question}
                  {f.sample ? <SampleTag /> : null}
                </span>
                <span className="faq-icon" aria-hidden="true">
                  <Icon name="plus" size={20} />
                </span>
              </summary>
              <p>{fillTokens(f.answer, state)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
