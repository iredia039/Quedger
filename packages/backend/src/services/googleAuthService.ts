/**
 * Google ID token verification.
 *
 * The browser gets an ID token (a signed JWT) from Google Identity Services and
 * sends it here. Decoding it in the browser proves nothing, so the server
 * verifies it with Google's public keys. verifyIdToken checks:
 *  - the signature (against Google's published certificates)
 *  - the issuer (accounts.google.com)
 *  - the expiry
 *  - the audience (must equal OUR Client ID, so tokens minted for other apps are rejected)
 */

import { OAuth2Client } from 'google-auth-library';
import { config } from '../config.js';

export interface GoogleProfile {
  /** Google's stable unique account ID. Never changes, unlike the email. */
  sub: string;
  email: string;
  emailVerified: boolean;
  givenName: string | null;
  name: string | null;
}

let client: OAuth2Client | null = null;

export function isGoogleSignInConfigured(): boolean {
  return config.googleClientId !== null;
}

/**
 * Verify a Google ID token and return the profile inside it.
 * Throws if the token is invalid, expired, or was issued for a different app.
 */
export async function verifyGoogleCredential(credential: string): Promise<GoogleProfile> {
  if (!config.googleClientId) {
    throw new Error('GOOGLE_CLIENT_ID is not configured');
  }
  client ??= new OAuth2Client();
  const ticket = await client.verifyIdToken({
    idToken: credential,
    audience: config.googleClientId,
  });
  const payload = ticket.getPayload();
  if (!payload || !payload.sub || !payload.email) {
    throw new Error('Google token is missing required claims');
  }
  return {
    sub: payload.sub,
    email: payload.email,
    emailVerified: payload.email_verified === true,
    givenName: payload.given_name ?? null,
    name: payload.name ?? null,
  };
}
