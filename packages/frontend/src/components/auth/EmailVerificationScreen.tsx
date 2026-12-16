import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { ApiResponse, AuthSession } from '@quedger/shared';
import type { VerificationChallenge } from '../../lib/emailVerification.ts';

interface EmailVerificationScreenProps {
  challenge: VerificationChallenge;
  verifyCode: (input: { verificationId: string; code: string }) => Promise<ApiResponse<AuthSession>>;
  resendCode: (input: { verificationId: string }) => Promise<ApiResponse<VerificationChallenge>>;
  onVerified: (session: AuthSession) => void;
  onBack: () => void;
}

export function EmailVerificationScreen({ challenge: initialChallenge, verifyCode, resendCode, onVerified, onBack }: EmailVerificationScreenProps) {
  const [challenge, setChallenge] = useState(initialChallenge);
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(initialChallenge.resendAfterSeconds);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  function updateDigits(index: number, value: string) {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      setDigits((current) => current.map((digit, position) => position === index ? '' : digit));
      return;
    }
    if (clean.length > 1) {
      pasteCode(clean);
      return;
    }
    setDigits((current) => current.map((digit, position) => position === index ? clean : digit));
    if (index < 5) inputs.current[index + 1]?.focus();
  }

  function pasteCode(value: string) {
    const next = value.replace(/\D/g, '').slice(0, 6).split('');
    setDigits([...next, ...Array(6 - next.length).fill('')]);
    inputs.current[Math.min(next.length, 5)]?.focus();
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) inputs.current[index - 1]?.focus();
    if (event.key === 'ArrowLeft' && index > 0) inputs.current[index - 1]?.focus();
    if (event.key === 'ArrowRight' && index < 5) inputs.current[index + 1]?.focus();
  }

  async function handleVerify(event: FormEvent) {
    event.preventDefault();
    const code = digits.join('');
    if (code.length !== 6) {
      setError('Enter the six-digit verification code.');
      return;
    }
    setError(null);
    setIsVerifying(true);
    const result = await verifyCode({ verificationId: challenge.verificationId, code });
    setIsVerifying(false);
    if (result.ok) onVerified(result.data);
    else {
      setDigits(Array(6).fill(''));
      inputs.current[0]?.focus();
      setError(result.code === 'OTP_EXPIRED' ? 'This code has expired. Request a new one.' : result.message);
    }
  }

  async function handleResend() {
    if (cooldown > 0 || isResending || isVerifying) return;
    setError(null);
    setIsResending(true);
    const result = await resendCode({ verificationId: challenge.verificationId });
    setIsResending(false);
    if (result.ok) {
      setChallenge(result.data);
      setCooldown(result.data.resendAfterSeconds);
      setDigits(Array(6).fill(''));
      inputs.current[0]?.focus();
    } else setError(result.code === 'OTP_EXPIRED' ? 'This verification request has expired. Start registration again.' : result.message);
  }

  return (
    <div className="card">
      <button type="button" onClick={onBack} className="mb-6 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300">
        ← Back to registration
      </button>
      <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Verify your email</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
        We sent a six-digit verification code to <strong className="text-slate-900 dark:text-slate-100">{maskEmail(challenge.email)}</strong>.
      </p>

      <form onSubmit={handleVerify} className="mt-6" noValidate>
        <fieldset disabled={isVerifying || isResending}>
          <legend className="label">Verification code</legend>
          <div className="mt-2 flex gap-2 sm:gap-3" onPaste={(event) => { event.preventDefault(); pasteCode(event.clipboardData.getData('text')); }}>
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(element) => { inputs.current[index] = element; }}
                aria-label={`Verification digit ${index + 1}`}
                className="input h-12 min-w-0 flex-1 px-1 text-center text-xl font-semibold"
                inputMode="numeric"
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                maxLength={1}
                value={digit}
                onChange={(event) => updateDigits(index, event.target.value)}
                onKeyDown={(event) => handleKeyDown(index, event)}
              />
            ))}
          </div>
        </fieldset>
        {error && <p role="alert" className="alert-error mt-4 text-sm">{error}</p>}
        <button type="submit" className="btn-primary mt-6 w-full" disabled={isVerifying || isResending}>
          {isVerifying ? 'Verifying…' : 'Verify email'}
        </button>
      </form>

      <div className="mt-5 text-center text-sm text-slate-500 dark:text-slate-400">
        Didn’t receive a code?{' '}
        <button type="button" onClick={() => void handleResend()} disabled={cooldown > 0 || isResending || isVerifying} className="font-medium text-brand-600 hover:text-brand-700 disabled:cursor-not-allowed disabled:text-slate-400 dark:text-brand-400 dark:hover:text-brand-300 dark:disabled:text-slate-600">
          {isResending ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
        </button>
      </div>
    </div>
  );
}

function maskEmail(email: string): string {
  const [name, domain] = email.split('@');
  if (!name || !domain) return email;
  const visible = name.length <= 2 ? name[0] : name.slice(0, 2);
  return `${visible}${'•'.repeat(Math.max(1, name.length - visible.length))}@${domain}`;
}
