import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { COPY } from '../../shared/copy';
import { THEME_CLASSES } from '../../shared/theme';
import { formatCountdown, RESEND_COOLDOWN_SECONDS } from './lockoutMath';
import { libraryService } from '../../services/libraryService';

const LOGO_SRC = `${import.meta.env.BASE_URL}assets/aistudio/file_00000000f730921196ff346f76cc629f_0dad41b3.png`;

interface LoginPageProps {
  onAuthenticated: () => void;
}

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  const configured = libraryService.isConfigured();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const [lockedSeconds, setLockedSeconds] = useState(0);
  const [resendSeconds, setResendSeconds] = useState(0);

  useEffect(() => {
    if (lockedSeconds <= 0 && resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockedSeconds((s) => (s > 0 ? s - 1 : 0));
      setResendSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockedSeconds > 0, resendSeconds > 0]);

  const handleSendCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (busy || lockedSeconds > 0 || !configured) return;

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError(COPY.wrongEmail);
      return;
    }

    setBusy(true);
    setError('');
    setInfo('');
    try {
      const res = await libraryService.callAuthOtp('send', trimmedEmail);
      if (res.lockedSeconds && res.lockedSeconds > 0) {
        setLockedSeconds(res.lockedSeconds);
      }
      if (res.resendWaitSeconds && res.resendWaitSeconds > 0) {
        setResendSeconds(res.resendWaitSeconds);
      }
      if (!res.ok) {
        setError(res.error || COPY.wrongEmail);
        return;
      }
      setStep('code');
      setCode('');
      setResendSeconds(res.resendWaitSeconds ?? RESEND_COOLDOWN_SECONDS);
      setInfo(
        `A login code was sent to ${trimmedEmail}. It expires in ${res.expiresMinutes ?? COPY.otpExpiresMinutes} minutes.`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || lockedSeconds > 0 || !configured) return;

    const cleanCode = code.trim().replace(/\s+/g, '');
    if (!cleanCode) {
      setError('Enter the login code from your email.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const res = await libraryService.callAuthOtp('verify', email.trim().toLowerCase(), cleanCode);
      if (res.lockedSeconds && res.lockedSeconds > 0) {
        setLockedSeconds(res.lockedSeconds);
      }
      if (!res.ok) {
        setError(res.error || 'Invalid or expired code.');
        return;
      }
      onAuthenticated();
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col items-center justify-center p-4 safe-top safe-bottom safe-x">
      <section className="w-full max-w-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-lg p-6 flex flex-col gap-5">
        <header className="flex items-center gap-3">
          <img
            src={LOGO_SRC}
            alt="Prompt Card logo"
            className="w-11 h-11 rounded-md object-cover bg-[#0B0C10] shrink-0"
          />
          <div>
            <h1 className="font-headline text-[20px] leading-7 font-bold">
              {COPY.appName}
            </h1>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Private sign-in with email code
            </p>
          </div>
        </header>

        {!configured && (
          <div
            role="alert"
            className="p-3.5 rounded-md border border-light-warning/50 dark:border-dark-warning/50 bg-light-warning-container/40 dark:bg-dark-warning-container/30 text-light-on-warning-container dark:text-dark-on-warning-container text-[13px] leading-5 flex flex-col gap-1.5"
          >
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              Supabase connection not configured
            </div>
            <p>
              Set <code className="font-mono text-[12px]">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono text-[12px]">VITE_SUPABASE_ANON_KEY</code> to
              enable private login and cloud sync. No library data is shown without a
              signed-in session.
            </p>
          </div>
        )}

        {lockedSeconds > 0 && (
          <div
            role="alert"
            className="flex items-center gap-2.5 p-3 rounded border border-light-error/50 bg-light-error-container/40 dark:bg-dark-error-container/40 text-light-on-error-container dark:text-dark-on-error-container text-[13px] font-medium"
          >
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Too many attempts. Try again in{' '}
              <strong className="font-mono tabular-nums">
                {formatCountdown(lockedSeconds)}
              </strong>
              .
            </span>
          </div>
        )}

        {error && lockedSeconds === 0 && (
          <div
            role="alert"
            className="flex items-center gap-2 p-3 rounded border border-light-error/50 bg-light-error-container/40 dark:bg-dark-error-container/40 text-light-on-error-container dark:text-dark-on-error-container text-[13px] font-medium"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div
            role="status"
            className="flex items-start gap-2 p-3 rounded border border-light-info/40 bg-light-info-container/40 dark:bg-dark-info-container/30 text-light-on-info-container dark:text-dark-on-info-container text-[13px]"
          >
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{info}</span>
          </div>
        )}

        {step === 'email' ? (
          <form onSubmit={handleSendCode} className="flex flex-col gap-4" noValidate>
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold tracking-[0.02em]">
                Email address
              </span>
              <div className="relative flex items-center">
                <Mail
                  className="w-4 h-4 absolute left-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="email"
                  autoFocus
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  disabled={!configured || busy || lockedSeconds > 0}
                  placeholder="Enter your allowed email"
                  className={`${THEME_CLASSES.inputBase} pl-10 disabled:opacity-60`}
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={!configured || busy || lockedSeconds > 0 || !email.trim()}
              className={`${THEME_CLASSES.primaryBtn} w-full`}
            >
              {busy
                ? 'Sending code...'
                : lockedSeconds > 0
                  ? `Locked (${formatCountdown(lockedSeconds)})`
                  : 'Send login code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="flex flex-col gap-4" noValidate>
            <div className="flex items-center justify-between gap-2 text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="truncate font-medium">{email.trim().toLowerCase()}</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setStep('email');
                  setError('');
                  setInfo('');
                  setCode('');
                }}
                className="inline-flex items-center gap-1 text-light-primary dark:text-dark-primary font-semibold hover:underline shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Change
              </button>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold tracking-[0.02em]">
                One-time login code
              </span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={8}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/[^\d]/g, ''));
                  if (error) setError('');
                }}
                disabled={busy || lockedSeconds > 0}
                placeholder="Enter 6-digit code"
                className={`${THEME_CLASSES.inputBase} font-mono tracking-[0.25em] text-center text-[18px] disabled:opacity-60`}
              />
            </label>

            <button
              type="submit"
              disabled={busy || lockedSeconds > 0 || code.length < 6}
              className={`${THEME_CLASSES.primaryBtn} w-full`}
            >
              {busy
                ? 'Verifying...'
                : lockedSeconds > 0
                  ? `Locked (${formatCountdown(lockedSeconds)})`
                  : 'Verify & sign in'}
            </button>

            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="inline-flex items-center gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                Code expires in {COPY.otpExpiresMinutes} min
              </span>
              <button
                type="button"
                disabled={busy || resendSeconds > 0 || lockedSeconds > 0}
                onClick={() => void handleSendCode()}
                className="font-semibold text-light-primary dark:text-dark-primary hover:underline disabled:opacity-50 disabled:no-underline"
              >
                {resendSeconds > 0
                  ? `Resend in ${formatCountdown(resendSeconds)}`
                  : 'Resend code'}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
