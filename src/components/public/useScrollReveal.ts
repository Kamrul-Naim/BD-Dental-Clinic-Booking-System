import { useEffect } from 'react';

/**
 * Blocks that ease up into place the first time they scroll into view.
 * One IntersectionObserver for the page, no scroll listeners: the motion
 * itself is a CSS animation of opacity and transform only, so it stays on
 * the compositor. Nothing is hidden without JavaScript or for visitors who
 * prefer reduced motion, and the booking form never moves.
 */
const SELECTORS = [
  '.studio-head',
  '.studio-photo',
  '.standards li',
  '.dentist-media',
  '.dentist-body',
  '.services .section-head',
  '.service-card',
  '.gallery .section-head',
  '.smile-case',
  '.gallery-cta',
  '.about-media',
  '.about .section-head',
  '.visit-steps li',
  '.reviews-summary',
  '.review-card',
  '.faq-head',
  '.faq-item',
  '.visit-card',
  '.visit-map',
  '.footer-cta',
].join(',');

/** Siblings start one after another, but never more than this many steps late. */
const MAX_STEP = 3;

export function useScrollReveal(refreshKey: unknown) {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    document.documentElement.classList.add('reveal-on');
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute('data-revealed', '');
          io.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
    );

    for (const el of document.querySelectorAll<HTMLElement>(SELECTORS)) {
      if (el.hasAttribute('data-revealed')) continue;
      const siblings = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.matches(SELECTORS)) : [el];
      el.style.setProperty('--reveal-step', String(Math.min(siblings.indexOf(el), MAX_STEP)));
      el.setAttribute('data-reveal', '');
      // Already scrolled past (a jump to #book, a reload halfway down): show it as it is.
      if (el.getBoundingClientRect().bottom < 0) {
        el.setAttribute('data-revealed', '');
        continue;
      }
      io.observe(el);
    }

    return () => io.disconnect();
  }, [refreshKey]);
}
