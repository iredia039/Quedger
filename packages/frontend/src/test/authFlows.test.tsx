import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '../lib/theme.tsx';
import { SocialAuthButtons } from '../components/auth/SocialAuthButtons.tsx';
import { EmailVerificationScreen } from '../components/auth/EmailVerificationScreen.tsx';
import { LoginPage } from '../pages/LoginPage.tsx';
import { RegisterPage } from '../pages/RegisterPage.tsx';
import type { VerificationChallenge } from '../lib/emailVerification.ts';
import {
  configureEmailVerificationAdapter,
  type EmailVerificationAdapter,
} from '../lib/emailVerification.ts';
import {
  configureSocialAuthAdapter,
  type SocialAuthAdapter,
} from '../lib/socialAuth.ts';
import type { ApiResponse, AuthSession } from '@quedger/shared';

// Hoisted mock state — vi.mock factories run before module-scope code, so all
// shared mocks must be created with vi.hoisted to avoid TDZ errors.
const mocks = vi.hoisted(() => {
  const user = () => ({
    id: 'user-1',
    email: 'merchant@example.com',
    role: 'merchant' as const,
    storeId: 'store-1',
    storeName: 'Test Store',
    storeSlug: 'test-store',
    createdAt: '2026-12-15T18:00:00.000Z',
  });
  const auth = {
    user: null,
    loading: false,
    error: null as string | null,
    login: vi.fn(),
    register: vi.fn(),
    establishSession: vi.fn(),
    logout: vi.fn(),
    clearError: vi.fn(),
  };
  return { user, auth };
});

// Mock the API client so auth pages never issue real network calls in tests.
vi.mock('../lib/api.js', () => ({
  api: {
    auth: {
      payoutSetup: vi.fn().mockResolvedValue({
        ok: true,
        data: { required: false, available: true, banks: [] },
      }),
      register: vi.fn().mockResolvedValue({ ok: true, data: { user: mocks.user() } }),
      login: vi.fn().mockResolvedValue({ ok: true, data: { user: mocks.user() } }),
      logout: vi.fn().mockResolvedValue({ ok: true, data: null }),
    },
  },
  resetCsrfToken: vi.fn(),
}));

// Mock the auth context so pages render without a full AuthProvider.
vi.mock('../lib/auth.tsx', () => ({
  useAuth: () => mocks.auth,
}));

import { api } from '../lib/api.js';

function unavailableSocialAdapter(): SocialAuthAdapter {
  return {
    async authenticate() {
      return {
        ok: false,
        code: 'SOCIAL_AUTH_UNAVAILABLE',
        message: 'This sign-in option is not available yet. Please use email and password.',
      };
    },
  };
}

function unavailableEmailAdapter(): EmailVerificationAdapter {
  return {
    async initiateRegistration() {
      return {
        ok: false,
        code: 'EMAIL_VERIFICATION_UNAVAILABLE',
        message: 'Email verification is not available yet. Please try again later.',
      };
    },
    async verifyCode() {
      return { ok: false, code: 'EMAIL_VERIFICATION_UNAVAILABLE', message: 'Unavailable.' };
    },
    async resendCode() {
      return { ok: false, code: 'EMAIL_VERIFICATION_UNAVAILABLE', message: 'Unavailable.' };
    },
  };
}

// Adapters are module-level singletons; restore the fail-closed defaults so
// tests cannot leak a configured adapter into later suites within this file.
afterEach(() => {
  configureSocialAuthAdapter(unavailableSocialAdapter());
  configureEmailVerificationAdapter(unavailableEmailAdapter());
  vi.clearAllMocks();
});

const challenge: VerificationChallenge = {
  verificationId: 'challenge-1',
  email: 'merchant@example.com',
  expiresAt: '2026-12-13T18:00:00.000Z',
  resendAfterSeconds: 0,
};

const session: AuthSession = { user: mocks.user() };

function renderAuthPage(page: React.ReactElement, initialPath: string) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/register" element={page} />
          <Route path="/login" element={page} />
          <Route path="/dashboard" element={<div data-testid="dashboard-reached" />} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  );
}

async function fillRegistrationForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Store name'), 'Test Store');
  await user.type(screen.getByLabelText('Email'), 'merchant@example.com');
  await user.type(screen.getByLabelText('Password'), 'correct horse battery');
}

describe('social authentication UI', () => {
  it('fails closed when a provider adapter is not configured', async () => {
    const user = userEvent.setup();
    render(<SocialAuthButtons onAuthenticated={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /continue with google/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/not available yet/i);
  });

  it('shows a loading state and disables both provider buttons while connecting', async () => {
    let finishRequest!: (value: ApiResponse<AuthSession>) => void;
    const pending = new Promise<ApiResponse<AuthSession>>((resolve) => {
      finishRequest = resolve;
    });
    configureSocialAuthAdapter({ authenticate: () => pending });

    const user = userEvent.setup();
    render(<SocialAuthButtons onAuthenticated={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /continue with google/i }));

    expect(screen.getByRole('button', { name: /connecting…/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /continue with apple/i })).toBeDisabled();

    finishRequest({ ok: false, code: 'AUTH_FAILED', message: 'Provider rejected the sign-in.' });
    await screen.findByRole('alert');
  });

  it('treats provider cancellation as a silent return, not an error', async () => {
    configureSocialAuthAdapter({
      async authenticate() {
        return { ok: false, code: 'AUTH_CANCELLED', message: 'The user closed the provider window.' };
      },
    });

    const user = userEvent.setup();
    render(<SocialAuthButtons onAuthenticated={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /continue with apple/i }));

    // Allow any stray state updates to flush before asserting absence.
    await user.click(screen.getByRole('button', { name: /continue with google/i }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows a recoverable error when backend authentication fails', async () => {
    configureSocialAuthAdapter({
      async authenticate() {
        return { ok: false, code: 'AUTH_FAILED', message: 'The provider could not verify your identity.' };
      },
    });

    const user = userEvent.setup();
    render(<SocialAuthButtons onAuthenticated={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /continue with google/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not verify your identity/i);
  });

  it('hands a backend-confirmed session to the authenticated callback only on success', async () => {
    const onAuthenticated = vi.fn();
    configureSocialAuthAdapter({
      async authenticate() {
        return { ok: true, data: session };
      },
    });

    const user = userEvent.setup();
    render(<SocialAuthButtons onAuthenticated={onAuthenticated} />);

    await user.click(screen.getByRole('button', { name: /continue with google/i }));

    expect(onAuthenticated).toHaveBeenCalledTimes(1);
    expect(onAuthenticated).toHaveBeenCalledWith(session);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('email verification UI', () => {
  it('accepts a pasted six-digit code and submits it to the adapter', async () => {
    const user = userEvent.setup();
    const verifyCode = vi.fn().mockResolvedValue({ ok: true, data: { user: {} } });
    render(
      <EmailVerificationScreen
        challenge={challenge}
        verifyCode={verifyCode}
        resendCode={vi.fn()}
        onVerified={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    fireEvent.paste(screen.getByLabelText('Verification digit 1'), {
      clipboardData: { getData: () => '123456' },
    });
    await user.click(screen.getByRole('button', { name: /verify email/i }));

    expect(verifyCode).toHaveBeenCalledWith({ verificationId: 'challenge-1', code: '123456' });
  });

  it('calls onVerified with the backend-confirmed session on success', async () => {
    const user = userEvent.setup();
    const onVerified = vi.fn();
    render(
      <EmailVerificationScreen
        challenge={challenge}
        verifyCode={vi.fn().mockResolvedValue({ ok: true, data: session })}
        resendCode={vi.fn()}
        onVerified={onVerified}
        onBack={vi.fn()}
      />,
    );

    fireEvent.paste(screen.getByLabelText('Verification digit 1'), {
      clipboardData: { getData: () => '654321' },
    });
    await user.click(screen.getByRole('button', { name: /verify email/i }));

    expect(onVerified).toHaveBeenCalledWith(session);
  });

  it('shows an expired-code message and clears the entered code', async () => {
    const user = userEvent.setup();
    const verifyCode = vi.fn().mockResolvedValue({ ok: false, code: 'OTP_EXPIRED', message: 'Expired.' });
    render(
      <EmailVerificationScreen
        challenge={challenge}
        verifyCode={verifyCode}
        resendCode={vi.fn()}
        onVerified={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText('Verification digit 1'), '1');
    await user.type(screen.getByLabelText('Verification digit 2'), '2');
    await user.type(screen.getByLabelText('Verification digit 3'), '3');
    await user.type(screen.getByLabelText('Verification digit 4'), '4');
    await user.type(screen.getByLabelText('Verification digit 5'), '5');
    await user.type(screen.getByLabelText('Verification digit 6'), '6');
    await user.click(screen.getByRole('button', { name: /verify email/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/expired/i);
    expect(screen.getByLabelText('Verification digit 1')).toHaveValue('');
  });

  it('shows an incorrect-code message from the backend and clears the entry', async () => {
    const user = userEvent.setup();
    const verifyCode = vi.fn().mockResolvedValue({
      ok: false,
      code: 'OTP_INVALID',
      message: 'That code is not correct. Try again.',
    });
    render(
      <EmailVerificationScreen
        challenge={challenge}
        verifyCode={verifyCode}
        resendCode={vi.fn()}
        onVerified={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    fireEvent.paste(screen.getByLabelText('Verification digit 1'), {
      clipboardData: { getData: () => '000000' },
    });
    await user.click(screen.getByRole('button', { name: /verify email/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/not correct/i);
    expect(screen.getByLabelText('Verification digit 6')).toHaveValue('');
    expect(verifyCode).toHaveBeenCalledWith({ verificationId: 'challenge-1', code: '000000' });
  });

  it('disables resend during the server-provided cooldown', () => {
    render(
      <EmailVerificationScreen
        challenge={{ ...challenge, resendAfterSeconds: 30 }}
        verifyCode={vi.fn()}
        resendCode={vi.fn()}
        onVerified={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /resend in 30s/i })).toBeDisabled();
  });

  it('restarts the cooldown from the resend response and clears entered digits', async () => {
    const user = userEvent.setup();
    const resendCode = vi.fn().mockResolvedValue({
      ok: true,
      data: { ...challenge, verificationId: 'challenge-2', resendAfterSeconds: 45 },
    });
    render(
      <EmailVerificationScreen
        challenge={challenge}
        verifyCode={vi.fn()}
        resendCode={resendCode}
        onVerified={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText('Verification digit 1'), '9');
    await user.click(screen.getByRole('button', { name: /^resend code$/i }));

    expect(resendCode).toHaveBeenCalledWith({ verificationId: 'challenge-1' });
    expect(await screen.findByRole('button', { name: /resend in 45s/i })).toBeDisabled();
    expect(screen.getByLabelText('Verification digit 1')).toHaveValue('');
  });

  it('shows the backend error when resending fails', async () => {
    const user = userEvent.setup();
    render(
      <EmailVerificationScreen
        challenge={challenge}
        verifyCode={vi.fn()}
        resendCode={vi.fn().mockResolvedValue({
          ok: false,
          code: 'RATE_LIMITED',
          message: 'Too many resend requests. Try again later.',
        })}
        onVerified={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /^resend code$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/too many resend requests/i);
  });

  it('blocks verification while a resend is in flight', async () => {
    let finishResend!: (value: ApiResponse<VerificationChallenge>) => void;
    const pending = new Promise<ApiResponse<VerificationChallenge>>((resolve) => {
      finishResend = resolve;
    });
    render(
      <EmailVerificationScreen
        challenge={challenge}
        verifyCode={vi.fn()}
        resendCode={() => pending}
        onVerified={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /^resend code$/i }));

    expect(screen.getByRole('button', { name: /sending…/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /verify email/i })).toBeDisabled();

    finishResend({ ok: true, data: { ...challenge, resendAfterSeconds: 10 } });
    await screen.findByRole('button', { name: /resend in 10s/i });
  });
});

describe('registration initiation', () => {
  it('switches to the OTP screen after a successful backend initiation and skips direct registration', async () => {
    const initiated: VerificationChallenge = { ...challenge, resendAfterSeconds: 20 };
    configureEmailVerificationAdapter({
      async initiateRegistration() {
        return { ok: true, data: initiated };
      },
      async verifyCode() {
        return { ok: false, code: 'OTP_INVALID', message: 'Invalid.' };
      },
      async resendCode() {
        return { ok: false, code: 'RATE_LIMITED', message: 'Limited.' };
      },
    });

    const user = userEvent.setup();
    renderAuthPage(<RegisterPage />, '/register');
    await fillRegistrationForm(user);
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('heading', { name: /verify your email/i })).toBeInTheDocument();
    expect(screen.getByText(/verification code to/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /resend in 20s/i })).toBeDisabled();
    expect(mocks.auth.register).not.toHaveBeenCalled();
    expect(api.auth.register).not.toHaveBeenCalled();
  });

  it('surfaces a backend initiation failure without calling direct registration', async () => {
    configureEmailVerificationAdapter({
      async initiateRegistration() {
        return { ok: false, code: 'RATE_LIMITED', message: 'Too many attempts. Try again shortly.' };
      },
      async verifyCode() {
        return { ok: false, code: 'OTP_INVALID', message: 'Invalid.' };
      },
      async resendCode() {
        return { ok: false, code: 'RATE_LIMITED', message: 'Limited.' };
      },
    });

    const user = userEvent.setup();
    renderAuthPage(<RegisterPage />, '/register');
    await fillRegistrationForm(user);
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/too many attempts/i);
    expect(mocks.auth.register).not.toHaveBeenCalled();
    expect(api.auth.register).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /create account/i })).toBeEnabled();
  });

  it('keeps the existing direct registration path when verification is unavailable', async () => {
    const user = userEvent.setup();
    mocks.auth.register.mockResolvedValueOnce(true);
    renderAuthPage(<RegisterPage />, '/register');
    await fillRegistrationForm(user);
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByTestId('dashboard-reached')).toBeInTheDocument();
    expect(mocks.auth.register).toHaveBeenCalledWith(
      'merchant@example.com',
      'correct horse battery',
      'Test Store',
      undefined,
    );
  });
});

describe('existing email/password login', () => {
  it('establishes the session and navigates after a successful backend login', async () => {
    const user = userEvent.setup();
    mocks.auth.login.mockResolvedValueOnce(true);
    renderAuthPage(<LoginPage />, '/login');

    await user.type(screen.getByLabelText('Email'), 'merchant@example.com');
    await user.type(screen.getByLabelText('Password'), 'correct horse battery');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(await screen.findByTestId('dashboard-reached')).toBeInTheDocument();
    expect(mocks.auth.login).toHaveBeenCalledWith('merchant@example.com', 'correct horse battery');
  });

  it('shows the backend error and stays on the login page when login fails', async () => {
    const user = userEvent.setup();
    mocks.auth.login.mockResolvedValueOnce(false);
    renderAuthPage(<LoginPage />, '/login');

    await user.type(screen.getByLabelText('Email'), 'merchant@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong password');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(screen.queryByTestId('dashboard-reached')).not.toBeInTheDocument();
    expect(mocks.auth.login).toHaveBeenCalledTimes(1);
  });

  it('blocks submission with inline validation errors for empty fields', async () => {
    const user = userEvent.setup();
    renderAuthPage(<LoginPage />, '/login');

    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(await screen.findByText('Email is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
    expect(mocks.auth.login).not.toHaveBeenCalled();
  });

  it('renders the social sign-in section alongside the email/password form', () => {
    renderAuthPage(<LoginPage />, '/login');

    expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with apple/i })).toBeInTheDocument();
    expect(screen.getByText('Or')).toBeInTheDocument();
  });
});
