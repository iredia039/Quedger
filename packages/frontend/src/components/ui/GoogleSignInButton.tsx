import { useEffect, useRef, useState } from 'react';

/**
 * "Continue with Google" button using Google Identity Services.
 *
 * Google renders the button and returns an ID token (`credential`). The token is
 * NOT trusted here — the parent sends it to POST /api/auth/google, where the
 * server verifies it with Google before creating a session.
 *
 * Renders nothing when VITE_GOOGLE_CLIENT_ID is not set, so the app still works
 * without Google configured.
 */

const GIS_SRC = 'https://accounts.google.com/gsi/client';

interface GoogleIdApi {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
    ux_mode?: 'popup';
  }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdApi } };
  }
}

let scriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = GIS_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        scriptPromise = null; // allow a retry on the next mount
        reject(new Error('Could not load Google sign-in.'));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

interface Props {
  onCredential: (credential: string) => void;
  disabled?: boolean;
}

export function GoogleSignInButton({ onCredential, disabled = false }: Props) {
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim();
  // Mock mode with no Client ID: show a stand-in button so the UI can be previewed.
  const mockPreview = !clientId && import.meta.env.VITE_USE_MOCKS === 'true';
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  const [failed, setFailed] = useState(false);

  // Keep the latest callback without re-initialising Google's button.
  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          ux_mode: 'popup',
          callback: (response) => {
            if (response.credential) callbackRef.current(response.credential);
          },
        });
        window.google.accounts.id.renderButton(containerRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: Math.min(containerRef.current.offsetWidth || 360, 400),
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  if (mockPreview) {
    return (
      <div className="mt-6">
        <div className="relative mb-4 flex items-center" aria-hidden="true">
          <div className="flex-1 border-t border-slate-200 dark:border-slate-700" />
          <span className="px-3 text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">or</span>
          <div className="flex-1 border-t border-slate-200 dark:border-slate-700" />
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onCredential('mock-google-credential')}
          className="flex w-full items-center justify-center gap-3 rounded border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/>
            <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/>
            <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/>
          </svg>
          Continue with Google (mock)
        </button>
      </div>
    );
  }

  if (!clientId) return null;

  if (failed) {
    return (
      <p role="alert" className="text-center text-sm text-slate-500 dark:text-slate-400">
        Google sign-in could not load. Check your connection and refresh.
      </p>
    );
  }

  return (
    <div className="mt-6">
      <div className="relative mb-4 flex items-center" aria-hidden="true">
        <div className="flex-1 border-t border-slate-200 dark:border-slate-700" />
        <span className="px-3 text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">or</span>
        <div className="flex-1 border-t border-slate-200 dark:border-slate-700" />
      </div>
      <div
        ref={containerRef}
        className={`flex w-full justify-center ${disabled ? 'pointer-events-none opacity-60' : ''}`}
        aria-label="Continue with Google"
      />
    </div>
  );
}
