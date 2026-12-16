import type { ApiResponse, AuthSession } from '@quedger/shared';

export type SocialProvider = 'google' | 'apple';

export interface SocialAuthRequest {
  provider: SocialProvider;
  /** The page the provider flow should return to after backend confirmation. */
  redirectPath?: string;
}

export interface SocialAuthAdapter {
  authenticate(request: SocialAuthRequest): Promise<ApiResponse<AuthSession>>;
}

const unavailable: SocialAuthAdapter = {
  async authenticate() {
    return {
      ok: false,
      code: 'SOCIAL_AUTH_UNAVAILABLE',
      message: 'This sign-in option is not available yet. Please use email and password.',
    };
  },
};

let adapter: SocialAuthAdapter = unavailable;

/**
 * The backend integration can register an implementation once its OAuth
 * callback and session contract are approved. Until then, social buttons fail
 * closed instead of pretending that authentication succeeded.
 */
export function configureSocialAuthAdapter(next: SocialAuthAdapter): void {
  adapter = next;
}

export const socialAuth = {
  authenticate: (request: SocialAuthRequest) => adapter.authenticate(request),
};
