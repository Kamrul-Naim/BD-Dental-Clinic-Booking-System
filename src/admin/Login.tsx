import { useRef, useState, type FormEvent } from 'react';
import { db } from '../lib/supabase';
import { messageOf } from '../lib/errors';
import { images } from '../config/images';
import { Icon } from '../components/ui/Icon';
import { Spinner } from '../components/ui/Spinner';
import { Link } from '../lib/router';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) next.email = 'Enter the email address you sign in with.';
    if (!password) next.password = 'Enter your password.';
    setErrors(next);
    setFormError(null);
    if (next.email) return emailRef.current?.focus();
    if (next.password) return passwordRef.current?.focus();

    setBusy(true);
    try {
      const { error } = await db().auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setFormError(
          error.message === 'Invalid login credentials'
            ? 'That email and password don’t match an account. Check them and try again.'
            : messageOf(error),
        );
        setBusy(false);
      }
      // On success the session changes and the admin check takes over this screen.
    } catch (err) {
      setFormError(messageOf(err));
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <main className="login-main">
        <div className="login-card">
          <p className="brand">
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-name">Clinic dashboard</span>
          </p>
          <h1>Sign in</h1>
          <p className="muted">For clinic staff. Patients can book from the website without an account.</p>

          <form onSubmit={submit} noValidate className="login-form">
            <div className="field" data-invalid={!!errors.email || undefined}>
              <label htmlFor="login-email">Email</label>
              <input
                ref={emailRef}
                id="login-email"
                type="email"
                autoComplete="username"
                inputMode="email"
                value={email}
                aria-invalid={!!errors.email || undefined}
                aria-describedby={errors.email ? 'login-email-error' : undefined}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errors.email ? (
                <p className="field-error" id="login-email-error">
                  {errors.email}
                </p>
              ) : null}
            </div>

            <div className="field" data-invalid={!!errors.password || undefined}>
              <label htmlFor="login-password">Password</label>
              <div className="password-wrap">
                <input
                  ref={passwordRef}
                  id="login-password"
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  aria-invalid={!!errors.password || undefined}
                  aria-describedby={errors.password ? 'login-password-error' : undefined}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={show ? 'Hide password' : 'Show password'}
                  aria-pressed={show}
                  onClick={() => setShow((v) => !v)}
                >
                  <Icon name={show ? 'eyeOff' : 'eye'} />
                </button>
              </div>
              {errors.password ? (
                <p className="field-error" id="login-password-error">
                  {errors.password}
                </p>
              ) : null}
            </div>

            {formError ? (
              <p className="inline-alert" role="alert">
                {formError}
              </p>
            ) : null}

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
              {busy ? (
                <>
                  <Spinner size={18} />
                  Signing in…
                </>
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          <p className="login-back">
            <Link to="/">Back to the website</Link>
          </p>
        </div>
      </main>
      <div className="login-media" aria-hidden="true">
        <img
          src={images.staffLogin.src}
          srcSet={images.staffLogin.srcSet}
          sizes="50vw"
          width={images.staffLogin.width}
          height={images.staffLogin.height}
          alt=""
        />
      </div>
    </div>
  );
}
