import { site } from '../config/site';
import { Link } from '../lib/router';
import { useAdminData } from './AdminData';

/** Plain-language prompts when something stops online booking from working. */
export function SetupHints() {
  const { settings, loading, error, notSetUp, timeZoneValid, services } = useAdminData();
  if (loading) return null;
  if (notSetUp) {
    return (
      <div className="notice" data-tone="danger" role="alert">
        <p className="notice-title">Online booking isn’t set up yet.</p>
        <p>Run the Full Setup SQL from the guide in the Supabase SQL Editor, then reload this page.</p>
      </div>
    );
  }
  if (error) return null;
  if (settings && !('time_zone' in settings)) {
    return (
      <div className="notice" data-tone="danger" role="alert">
        <p className="notice-title">Online booking needs a database update.</p>
        <p>
          This database was set up with an earlier version of the guide. Don’t run the Full Setup SQL again: it can’t
          update existing tables. Run <code>supabase/update-existing.sql</code> in the SQL Editor instead.
        </p>
      </div>
    );
  }
  if (!settings) {
    return (
      <div className="notice" data-tone="danger">
        <p className="notice-title">Online booking is off until you add your clinic details.</p>
        <p>
          <Link to="/admin/settings">Open Clinic settings</Link> to add them.
        </p>
      </div>
    );
  }
  if (!timeZoneValid) {
    return (
      <div className="notice" data-tone="danger">
        <p className="notice-title">Online booking is off until you choose your time zone.</p>
        <p>
          <Link to="/admin/settings">Open Clinic settings</Link> and choose your business time zone.
        </p>
      </div>
    );
  }
  if (!services.some((s) => s.is_active)) {
    return (
      <div className="notice" data-tone="warning">
        <p className="notice-title">No service can be booked online.</p>
        <p>
          <Link to="/admin/services">Add or activate a service</Link> so patients can book.
        </p>
      </div>
    );
  }
  if (settings.time_zone === site.sampleTimeZone) {
    return (
      <div className="notice" data-tone="info">
        <p>
          Your time zone is still the sample from setup ({site.sampleTimeZone}). If your clinic is somewhere else,{' '}
          <Link to="/admin/settings">change it in Clinic settings</Link>.
        </p>
      </div>
    );
  }
  return null;
}
