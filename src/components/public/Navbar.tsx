import { useEffect, useRef, useState } from 'react';
import { Icon } from '../ui/Icon';
import { telHref } from '../../lib/format';
import { dentist, faqs, isShown, reviews, smileCases } from '../../config/clinic';
import { todayHours } from './clinicInfo';
import type { PublicState } from './usePublicData';

interface NavLink {
  href: string;
  label: string;
  /** Left out of the desktop bar to keep it on one line; always in the phone menu. */
  menuOnly?: boolean;
}

function navLinks(): NavLink[] {
  return [
    { href: '#studio', label: 'The studio' },
    isShown(dentist) ? { href: '#dentist', label: 'Your dentist' } : null,
    { href: '#services', label: 'Treatments' },
    smileCases.some(isShown) ? { href: '#gallery', label: 'Smile gallery' } : null,
    reviews.some(isShown) ? { href: '#reviews', label: 'Reviews' } : null,
    faqs.some(isShown) ? { href: '#faq', label: 'FAQ', menuOnly: true } : null,
    { href: '#visit', label: 'Visit us' },
  ].filter((l): l is NavLink => !!l);
}

export function Navbar({ clinicName, state }: { clinicName: string; state: PublicState }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const links = navLinks();

  const settings = state.status === 'ready' ? state.data.settings : null;
  const phone = settings?.clinic_phone?.trim() || null;
  const address = settings?.clinic_address?.trim() || null;
  const today = todayHours(state);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 1240) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    document.documentElement.dataset.menuOpen = 'true';
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      delete document.documentElement.dataset.menuOpen;
    };
  }, [open]);

  return (
    <header className="site-header" data-solid={scrolled || open || undefined}>
      <div className="topbar">
        <div className="wrap topbar-row">
          {today ? (
            <p className="topbar-item tnum">
              <span className="status-dot" data-open={today.open || undefined} aria-hidden="true" />
              {today.text}
            </p>
          ) : (
            <span />
          )}
          <div className="topbar-right">
            {address ? (
              <a className="topbar-item" href="#visit">
                <Icon name="pin" size={16} />
                {address}
              </a>
            ) : null}
            {phone ? (
              <a className="topbar-item tnum" href={telHref(phone)}>
                <Icon name="phone" size={16} />
                {phone}
              </a>
            ) : null}
          </div>
        </div>
      </div>

      <div className="header-bar">
        <div className="wrap header-row">
          <a className="brand" href="#main" onClick={() => setOpen(false)}>
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-name">{clinicName}</span>
          </a>

          <nav className="main-nav" aria-label="Main">
            <ul>
              {links.filter((l) => !l.menuOnly).map((l) => (
                <li key={l.href}>
                  <a href={l.href}>{l.label}</a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="header-actions">
            <a className="btn btn-primary header-cta" href="#book">
              Book appointment
            </a>
            <button
              ref={toggleRef}
              type="button"
              className="menu-toggle"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen((v) => !v)}
            >
              <Icon name={open ? 'close' : 'menu'} size={22} />
            </button>
          </div>
        </div>
      </div>

      <div id="mobile-menu" className="mobile-menu" hidden={!open}>
        <nav className="wrap" aria-label="Main, mobile">
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={() => setOpen(false)}>
                  {l.label}
                  <Icon name="arrowRight" size={20} />
                </a>
              </li>
            ))}
          </ul>
          <div className="mobile-menu-actions">
            <a className="btn btn-primary btn-lg btn-block" href="#book" onClick={() => setOpen(false)}>
              Book appointment
            </a>
            {phone ? (
              <a className="btn btn-secondary btn-lg btn-block tnum" href={telHref(phone)}>
                <Icon name="phone" size={18} />
                Call {phone}
              </a>
            ) : null}
          </div>
          {today ? <p className="mobile-menu-note tnum">{today.text}</p> : null}
        </nav>
      </div>
    </header>
  );
}
