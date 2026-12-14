import '../styles/admin.css';
import { useEffect } from 'react';
import { useAdminAuth } from './useAdminAuth';
import { Login } from './Login';
import { AdminLayout, ADMIN_ROUTES } from './AdminLayout';
import { ToastProvider } from './ui/Toast';
import { AdminDataProvider } from './AdminData';
import { PageSpinner } from '../components/ui/Spinner';
import { Link } from '../lib/router';
import { Overview } from './pages/Overview';
import { AppointmentsPage } from './pages/Appointments';
import { ServicesPage } from './pages/Services';
import { HoursPage } from './pages/Hours';
import { BlockedDatesPage } from './pages/BlockedDates';
import { SettingsPage } from './pages/Settings';

function pageFor(path: string) {
  switch (path) {
    case '/admin':
      return <Overview />;
    case '/admin/appointments':
      return <AppointmentsPage />;
    case '/admin/services':
      return <ServicesPage />;
    case '/admin/hours':
      return <HoursPage />;
    case '/admin/blocked-dates':
      return <BlockedDatesPage />;
    case '/admin/settings':
      return <SettingsPage />;
    default:
      return null;
  }
}

export default function AdminApp({ path }: { path: string }) {
  const { auth, retry, signOut } = useAdminAuth();

  useEffect(() => {
    const route = ADMIN_ROUTES.find((r) => r.path === path);
    document.title = route ? `${route.label} — Clinic dashboard` : 'Clinic dashboard';
  }, [path]);

  if (auth.status === 'loading') return <PageSpinner label="Checking your session" />;
  if (auth.status === 'signed-out') return <Login />;
  if (auth.status === 'checking') return <PageSpinner label="Checking your admin access" />;

  if (auth.status === 'not-admin') {
    return (
      <main className="auth-message">
        <div className="auth-message-card">
          <span className="brand-mark" aria-hidden="true" />
          <h1>You are signed in, but you are not authorized as an admin.</h1>
          <p>
            Signed in as <strong>{auth.user.email ?? 'this account'}</strong>. Ask the clinic owner to add your user
            id to the admin list, then sign in again.
          </p>
          <p className="muted small">Your user id: <code>{auth.user.id}</code></p>
          <div className="row-actions">
            <button type="button" className="btn btn-primary" onClick={() => void signOut()}>
              Sign out
            </button>
            <Link className="btn btn-secondary" to="/">
              Go to the website
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (auth.status === 'error') {
    return (
      <main className="auth-message">
        <div className="auth-message-card" role="alert">
          <span className="brand-mark" aria-hidden="true" />
          {auth.notSetUp ? (
            <>
              <h1>Online booking isn’t set up yet.</h1>
              <p>Run the Full Setup SQL from the guide in the Supabase SQL Editor, then reload this page.</p>
            </>
          ) : (
            <>
              <h1>We couldn’t check your admin access.</h1>
              <p>{auth.message}</p>
            </>
          )}
          <div className="row-actions">
            <button type="button" className="btn btn-primary" onClick={retry}>
              Try again
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => void signOut()}>
              Sign out
            </button>
          </div>
        </div>
      </main>
    );
  }

  const page = pageFor(path);
  return (
    <ToastProvider>
      <AdminDataProvider>
        <AdminLayout path={path} email={auth.user.email ?? ''} onSignOut={signOut}>
          {page ?? (
            <div className="admin-page">
              <h1>We can’t find that page</h1>
              <p className="muted">
                <Link to="/admin">Go to the overview</Link>
              </p>
            </div>
          )}
        </AdminLayout>
      </AdminDataProvider>
    </ToastProvider>
  );
}
