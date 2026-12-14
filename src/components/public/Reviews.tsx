import { site } from '../../config/site';
import { isShown, rating, reviews } from '../../config/clinic';
import { Icon } from '../ui/Icon';
import { SampleTag, Stars } from './clinicInfo';

export function Reviews() {
  const shown = reviews.filter(isShown);
  const showRating = isShown(rating);
  if (!shown.length && !showRating) return null;

  return (
    <section id="reviews" className="section reviews" aria-labelledby="reviews-title">
      <div className="wrap reviews-grid">
        <div className="reviews-summary">
          <h2 id="reviews-title">{site.reviews.title}</h2>
          <p className="section-lead">{site.reviews.lead}</p>
          {showRating ? (
            <div className="rating-card">
              <p className="rating-score tnum">{rating.score.toFixed(1)}</p>
              <div>
                <Stars value={rating.score} size={20} />
                <p className="rating-count tnum">
                  Average from {rating.count} {rating.source} reviews
                  {rating.sample ? <SampleTag /> : null}
                </p>
              </div>
              {rating.url ? (
                <a className="rating-link" href={rating.url} target="_blank" rel="noreferrer">
                  Read every review on {rating.source}
                  <Icon name="external" size={16} />
                </a>
              ) : null}
            </div>
          ) : null}
        </div>

        {shown.length ? (
          <ul className="review-list">
            {shown.map((r) => (
              <li key={r.name + r.when} className="review-card">
                <Stars value={r.stars} size={16} />
                <blockquote>
                  <p>{r.text}</p>
                </blockquote>
                <p className="review-by">
                  <span className="review-avatar" aria-hidden="true">
                    {r.name.trim().charAt(0)}
                  </span>
                  <span>
                    <strong>{r.name}</strong>
                    <span className="review-meta">
                      {r.treatment ? `${r.treatment}, ` : ''}
                      {r.when}
                    </span>
                  </span>
                  {r.sample ? <SampleTag /> : null}
                </p>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
