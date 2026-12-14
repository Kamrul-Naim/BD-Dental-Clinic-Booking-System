import { useEffect, useState } from 'react';
import { Icon } from '../ui/Icon';
import { telHref } from '../../lib/format';

/** A thumb-reach booking bar on phones. It steps aside while the booking form is on screen. */
export function MobileBookBar({ phone }: { phone: string | null }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const target = document.getElementById('book');
    const hero = document.querySelector('.hero');
    if (!target || !('IntersectionObserver' in window)) return;
    let bookingVisible = false;
    let heroVisible = true;
    const update = () => setHidden(bookingVisible || heroVisible);
    const bookObs = new IntersectionObserver(([entry]) => {
      bookingVisible = entry.isIntersecting;
      update();
    });
    const heroObs = new IntersectionObserver(
      ([entry]) => {
        heroVisible = entry.isIntersecting;
        update();
      },
      { rootMargin: '-40% 0px 0px 0px' },
    );
    bookObs.observe(target);
    if (hero) heroObs.observe(hero);
    else heroVisible = false;
    update();
    return () => {
      bookObs.disconnect();
      heroObs.disconnect();
    };
  }, []);

  return (
    <div className="mobile-book-bar" data-hidden={hidden || undefined} aria-hidden={hidden || undefined}>
      <a className="btn btn-primary" href="#book" tabIndex={hidden ? -1 : undefined}>
        Book your appointment
      </a>
      {phone ? (
        <a
          className="btn btn-secondary btn-icon"
          href={telHref(phone)}
          aria-label={`Call ${phone}`}
          tabIndex={hidden ? -1 : undefined}
        >
          <Icon name="phone" />
        </a>
      ) : null}
    </div>
  );
}
