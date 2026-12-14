import { lazy, Suspense } from 'react';
import { isSupabaseConfigured } from './lib/supabase';
import { usePathname } from './lib/router';
import { SetupRequired } from './components/SetupRequired';
import { PageSpinner } from './components/ui/Spinner';
import { PublicSite } from './components/public/PublicSite';
import { NotFound } from './components/NotFound';

const AdminApp = lazy(() => import('./admin/AdminApp'));

export function App() {
  const path = usePathname();

  if (!isSupabaseConfigured) return <SetupRequired />;

  if (path === '/admin' || path.startsWith('/admin/')) {
    return (
      <Suspense fallback={<PageSpinner label="Loading the dashboard" />}>
        <AdminApp path={path} />
      </Suspense>
    );
  }

  if (path === '/' || path === '/index.html') return <PublicSite />;
  return <NotFound />;
}
