import { Link } from '../lib/router';

export function NotFound() {
  return (
    <main className="setup-page">
      <div className="setup-card">
        <span className="brand-mark" aria-hidden="true" />
        <h1>We can’t find that page</h1>
        <p>The link may be out of date. You can still book an appointment from the home page.</p>
        <p>
          <Link className="btn btn-primary" to="/">
            Go to the home page
          </Link>
        </p>
      </div>
    </main>
  );
}
