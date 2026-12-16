import { useState } from 'react';
import type { AuthSession } from '@quedger/shared';
import { socialAuth, type SocialProvider } from '../../lib/socialAuth.ts';

interface SocialAuthButtonsProps {
  onAuthenticated: (session: AuthSession) => void;
  redirectPath?: string;
}

export function SocialAuthButtons({ onAuthenticated, redirectPath = '/dashboard' }: SocialAuthButtonsProps) {
  const [activeProvider, setActiveProvider] = useState<SocialProvider | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSocialAuth(provider: SocialProvider) {
    if (activeProvider) return;
    setError(null);
    setActiveProvider(provider);
    const result = await socialAuth.authenticate({ provider, redirectPath });
    setActiveProvider(null);
    if (result.ok) {
      onAuthenticated(result.data);
    } else if (result.code !== 'AUTH_CANCELLED') {
      setError(result.message);
    }
  }

  return (
    <section aria-label="Social sign-in" className="mt-6">
      <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
        <span className="h-px flex-1 bg-border dark:bg-slate-800" />
        <span>Or</span>
        <span className="h-px flex-1 bg-border dark:bg-slate-800" />
      </div>

      {error && <p role="alert" className="alert-error mt-4 text-sm">{error}</p>}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          className="btn-secondary w-full justify-center gap-2"
          onClick={() => void handleSocialAuth('google')}
          disabled={activeProvider !== null}
        >
          <GoogleIcon />
          {activeProvider === 'google' ? 'Connecting…' : 'Continue with Google'}
        </button>
        <button
          type="button"
          className="btn-secondary w-full justify-center gap-2"
          onClick={() => void handleSocialAuth('apple')}
          disabled={activeProvider !== null}
        >
          <AppleIcon />
          {activeProvider === 'apple' ? 'Connecting…' : 'Continue with Apple'}
        </button>
      </div>
    </section>
  );
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
      <path fill="#4285F4" d="M21.6 12.23c0-.72-.06-1.42-.18-2.09H12v3.96h5.38a4.6 4.6 0 01-1.99 3.02v2.51h3.22c1.89-1.74 2.99-4.3 2.99-7.4Z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.61-2.37l-3.22-2.51c-.9.6-2.05.96-3.39.96-2.61 0-4.82-1.76-5.61-4.13H3.06v2.59A10 10 0 0012 22Z" />
      <path fill="#FBBC05" d="M6.39 13.95a6 6 0 010-3.9V7.46H3.06a10 10 0 000 9.08l3.33-2.59Z" />
      <path fill="#EA4335" d="M12 5.92c1.47 0 2.79.5 3.83 1.49l2.87-2.87C16.95 2.94 14.7 2 12 2a10 10 0 00-8.94 5.46l3.33 2.59C7.18 7.68 9.39 5.92 12 5.92Z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
      <path d="M17.05 12.54c-.02-2.24 1.83-3.32 1.92-3.37a4.14 4.14 0 00-3.25-1.76c-1.37-.14-2.69.82-3.39.82-.7 0-1.78-.8-2.93-.78a4.32 4.32 0 00-3.64 2.22c-1.57 2.72-.4 6.73 1.1 8.93.75 1.08 1.62 2.29 2.77 2.25 1.12-.05 1.54-.72 2.9-.72 1.35 0 1.74.72 2.92.69 1.21-.02 1.96-1.1 2.7-2.19a8.97 8.97 0 001.23-2.54 3.93 3.93 0 01-2.33-3.55Zm-2.22-6.58a3.9 3.9 0 00.89-2.8 4 4 0 00-2.57 1.33 3.72 3.72 0 00-.92 2.69 3.3 3.3 0 002.6-1.22Z" />
    </svg>
  );
}
