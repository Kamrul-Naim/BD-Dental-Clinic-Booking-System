import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from '../lib/router';
import { Icon, type IconName } from '../components/ui/Icon';
import { useAdminData } from './AdminData';

export const ADMIN_ROUTES: { path: string; label: string; icon: IconName }[] = [
  { path: '/admin', label: 'Overview', icon: 'home' },
  { path: '/admin/appointments', label: 'Appointments', icon: 'calendar' },
  { path: '/admin/services', label: 'Services', icon: 'list' },
  { path: '/admin/hours', label: 'Business hours', icon: 'clock' },
  { path: '/admin/blocked-dates', label: 'Blocked dates', icon: 'ban' },
  { path: '/admin/settings', label: 'Clinic settings', icon: 'settings' },
];

interface Props {
  path: string;
  email: string;
  onSignOut: () => Promise<void>;
  children: ReactNode;
}

export function AdminLayout({ path, email, onSignOut, children }: Props) {
  const { settings } = useAdminData();
  const [menuOpen, setMenuOpen] = useState(false);
  const panelRef = useRef<HTMLDialogElement>(null);
  const clinicName = settings?.clinic_name || 'Clinic dashboard';

  useEffect(() => {
    const dialog = panelRef.current;
    if (!dialog) return;
    if (menuOpen && !dialog.open) dialog.showModal();
    if (!menuOpen && dialog.open) dialog.close();
  }, [menuOpen]);

  useEffect(() => setMenuOpen(false), [path]);

  const nav = (
    <nav aria-label="Dashboard">
      <ul className="admin-nav">
        {ADMIN_ROUTES.map((r) => (
          <li key={r.path}>
            <Link to={r.path} aria-current={path === r.path ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
              <Icon name={r.icon} />
              {r.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );

  const footer = (
    <div className="admin-side-foot">
      <a className="admin-side-link" href="/" target="_blank" rel="noreferrer">
        <Icon name="external" size={18} />
        View website
      </a>
      <p className="admin-user" title={email}>
        {email}
      </p>
      <button type="button" className="admin-side-link" onClick={() => void onSignOut()}>
        <Icon name="logout" size={18} />
        Sign out
      </button>
    </div>
  );

  return (
    <div className="admin-shell">
      <a className="skip-link" href="#admin-main">
        Skip to content
      </a>

      <aside className="admin-sidebar">
        <p className="brand admin-brand">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">{clinicName}</span>
        </p>
        {nav}
        {footer}
      </aside>

      <header className="admin-topbar">
        <p className="brand admin-brand">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">{clinicName}</span>
        </p>
        <button
          type="button"
          className="icon-btn"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls="admin-menu"
          onClick={() => setMenuOpen(true)}
        >
          <Icon name="menu" size={22} />
        </button>
      </header>

      <dialog
        id="admin-menu"
        ref={panelRef}
        className="admin-panel"
        aria-label="Dashboard menu"
        onClose={() => setMenuOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setMenuOpen(false);
        }}
      >
        <div className="admin-panel-inner">
          <div className="admin-panel-head">
            <p className="brand admin-brand">
              <span className="brand-mark" aria-hidden="true" />
              <span className="brand-name">{clinicName}</span>
            </p>
            <button type="button" className="icon-btn" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
              <Icon name="close" size={22} />
            </button>
          </div>
          {nav}
          {footer}
        </div>
      </dialog>

      <main id="admin-main" className="admin-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
