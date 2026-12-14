export function Spinner({ label, size = 20 }: { label?: string; size?: number }) {
  return (
    <span className="spinner" style={{ width: size, height: size }} role={label ? 'status' : undefined}>
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}

export function PageSpinner({ label }: { label: string }) {
  return (
    <div className="page-spinner" role="status">
      <span className="spinner" style={{ width: 28, height: 28 }} aria-hidden="true" />
      <p>{label}…</p>
    </div>
  );
}
