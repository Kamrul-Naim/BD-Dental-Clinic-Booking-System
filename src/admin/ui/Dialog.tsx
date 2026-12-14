import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react';
import { Icon } from '../../components/ui/Icon';
import { Spinner } from '../../components/ui/Spinner';

/** Native <dialog> as a side drawer: focus is trapped and Escape closes it. */
export function Drawer({
  open,
  title,
  description,
  onClose,
  onSubmit,
  submitLabel,
  saving,
  error,
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
  submitLabel: string;
  saving: boolean;
  error?: string | null;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      {open ? (
        <form className="drawer-inner" onSubmit={onSubmit} noValidate>
          <header className="drawer-head">
            <div>
              <h2 id={titleId}>{title}</h2>
              {description ? <p className="muted">{description}</p> : null}
            </div>
            <button type="button" className="icon-btn" aria-label="Close" onClick={onClose} disabled={saving}>
              <Icon name="close" />
            </button>
          </header>
          <div className="drawer-body">
            {children}
            {error ? (
              <p className="inline-alert" role="alert">
                {error}
              </p>
            ) : null}
          </div>
          <footer className="drawer-foot">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Spinner size={18} /> : null}
              {saving ? 'Saving…' : submitLabel}
            </button>
          </footer>
        </form>
      ) : null}
    </dialog>
  );
}

/** A yes/no question before something hard to undo. */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel = 'Keep it',
  tone = 'danger',
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const bodyId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="confirm"
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
    >
      {open ? (
        <div className="confirm-inner">
          <h2 id={titleId}>{title}</h2>
          <div id={bodyId} className="confirm-body">
            {body}
          </div>
          <div className="confirm-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy} autoFocus>
              {cancelLabel}
            </button>
            <button
              type="button"
              className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`}
              onClick={onConfirm}
              disabled={busy}
            >
              {busy ? <Spinner size={18} /> : null}
              {confirmLabel}
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
