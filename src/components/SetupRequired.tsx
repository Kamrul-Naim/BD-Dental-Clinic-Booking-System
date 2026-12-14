/** Shown instead of the site when the Supabase environment variables are missing. */
export function SetupRequired() {
  return (
    <main className="setup-page">
      <div className="setup-card">
        <span className="brand-mark" aria-hidden="true" />
        <h1>This site isn’t connected to its database yet</h1>
        <p>
          Online booking and the clinic dashboard need a Supabase project. Nothing is shown here until it’s
          connected, so visitors never see sample data.
        </p>
        <h2>For the site owner</h2>
        <ol>
          <li>
            Create a file named <code>.env.local</code> in the project folder with your project’s URL and
            publishable (anon) key:
            <pre>
              <code>{`VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-key`}</code>
            </pre>
          </li>
          <li>
            Run <code>npm run build</code> again and upload the new <code>dist</code> folder.
          </li>
        </ol>
        <p className="muted">Both values are in Supabase under Project Settings → API.</p>
      </div>
    </main>
  );
}
