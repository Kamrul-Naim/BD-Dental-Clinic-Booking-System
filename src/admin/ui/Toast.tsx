import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../../components/ui/Icon';

type Tone = 'success' | 'error';
interface Toast {
  id: number;
  tone: Tone;
  message: string;
}

interface ToastApi {
  success: (message: string) => void;
  error: (message: string) => void;
}

const Ctx = createContext<ToastApi | null>(null);

/** Save feedback: "Saved", or the database's own error message. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const push = useCallback(
    (tone: Tone, message: string) => {
      const id = next.current++;
      setToasts((list) => [...list.slice(-3), { id, tone, message }]);
      window.setTimeout(() => dismiss(id), tone === 'success' ? 4000 : 9000);
    },
    [dismiss],
  );

  const api = useRef<ToastApi>({ success: () => {}, error: () => {} });
  api.current.success = (m) => push('success', m);
  api.current.error = (m) => push('error', m);

  const success = toasts.filter((t) => t.tone === 'success');
  const errors = toasts.filter((t) => t.tone === 'error');

  const render = (t: Toast) => (
    <div key={t.id} className="toast" data-tone={t.tone}>
      <span className="toast-icon" aria-hidden="true">
        <Icon name={t.tone === 'success' ? 'check' : 'close'} size={16} />
      </span>
      <p>{t.message}</p>
      <button type="button" className="toast-close" aria-label="Dismiss message" onClick={() => dismiss(t.id)}>
        <Icon name="close" size={16} />
      </button>
    </div>
  );

  return (
    <Ctx.Provider value={api.current}>
      {children}
      <div className="toast-region">
        <div role="status" aria-live="polite">
          {success.map(render)}
        </div>
        <div role="alert" aria-live="assertive">
          {errors.map(render)}
        </div>
      </div>
    </Ctx.Provider>
  );
}

export function useToast(): ToastApi {
  const value = useContext(Ctx);
  if (!value) throw new Error('useToast must be used inside ToastProvider');
  return value;
}
