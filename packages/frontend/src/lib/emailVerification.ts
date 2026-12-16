import type { ApiResponse, AuthSession } from '@quedger/shared';

export interface RegistrationInitiationInput {
  email: string;
  password: string;
  storeName: string;
  payout?: { bankCode: string; accountNumber: string; accountName: string; consent: boolean };
}

export interface VerificationChallenge {
  verificationId: string;
  email: string;
  expiresAt: string;
  resendAfterSeconds: number;
}

export interface EmailVerificationAdapter {
  initiateRegistration(input: RegistrationInitiationInput): Promise<ApiResponse<VerificationChallenge>>;
  verifyCode(input: { verificationId: string; code: string }): Promise<ApiResponse<AuthSession>>;
  resendCode(input: { verificationId: string }): Promise<ApiResponse<VerificationChallenge>>;
}

const unavailable: EmailVerificationAdapter = {
  async initiateRegistration() {
    return {
      ok: false,
      code: 'EMAIL_VERIFICATION_UNAVAILABLE',
      message: 'Email verification is not available yet. Please try again later.',
    };
  },
  async verifyCode() {
    return {
      ok: false,
      code: 'EMAIL_VERIFICATION_UNAVAILABLE',
      message: 'Email verification is not available yet. Please try again later.',
    };
  },
  async resendCode() {
    return {
      ok: false,
      code: 'EMAIL_VERIFICATION_UNAVAILABLE',
      message: 'Email verification is not available yet. Please try again later.',
    };
  },
};

let adapter: EmailVerificationAdapter = unavailable;

/**
 * Registers the backend-backed implementation when its endpoint contracts are
 * available. No OTP or session is trusted in this frontend-only fallback.
 */
export function configureEmailVerificationAdapter(next: EmailVerificationAdapter): void {
  adapter = next;
}

export const emailVerification = {
  initiateRegistration: (input: RegistrationInitiationInput) => adapter.initiateRegistration(input),
  verifyCode: (input: { verificationId: string; code: string }) => adapter.verifyCode(input),
  resendCode: (input: { verificationId: string }) => adapter.resendCode(input),
};
