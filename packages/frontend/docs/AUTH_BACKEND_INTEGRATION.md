# Authentication backend integration handoff

Quedger’s frontend now contains the UI and typed adapter boundaries for social sign-in and email verification. The current backend still supports only the existing email/password session endpoints, so the new flows fail closed until the backend contracts below are implemented and approved.

The frontend must continue to use the existing API client, `credentials: 'include'`, the server-issued HttpOnly session cookie, and the existing CSRF token flow. It must not receive or store provider private keys, passwords, OTPs, or bearer session tokens.

## Email verification

### Registration initiation

Proposed contract — backend approval required:

- Method/path: backend team to provide the approved endpoint.
- Request: the existing registration fields (`email`, `password`, `storeName`, and the existing optional Paystack payout fields).
- Success: a challenge containing an opaque `verificationId`, normalized/destination `email`, `expiresAt`, and `resendAfterSeconds`.
- The response must not create an authenticated session yet.
- Password handling, OTP generation, hashing, delivery, expiry, and rate limiting remain server responsibilities.

### OTP verification

Proposed contract — backend approval required:

- Method/path: backend team to provide the approved endpoint.
- Request: `{ verificationId, code }`, where `code` is exactly six digits.
- Success: backend atomically verifies the challenge, creates the account if appropriate, regenerates the session, sets the HttpOnly cookie, and returns the existing `{ user }` session shape.
- The frontend must not treat a code, redirect, or UI state as proof of authentication.

Expected errors should use safe machine-readable codes, for example:

- `OTP_INVALID` — code is incorrect.
- `OTP_EXPIRED` — challenge has expired.
- `OTP_ATTEMPTS_EXCEEDED` — challenge is locked/rate limited.
- `VALIDATION_ERROR` — request is invalid.
- `RATE_LIMITED` — resend or verification limit reached.

The backend must define the exact expiry period, maximum attempts, resend cooldown, resend limit, whether resending invalidates the previous code, and whether the challenge is bound to the submitted registration data.

### Resend verification code

Proposed contract — backend approval required:

- Method/path: backend team to provide the approved endpoint.
- Request: `{ verificationId }`.
- Success: a replacement challenge with the same opaque identifier or a new identifier, `email`, `expiresAt`, and `resendAfterSeconds`.
- The endpoint must be rate limited and must not reveal whether an unrelated email address has an account.

## Google authentication

The frontend adapter expects a backend-confirmed result with the existing `AuthSession` shape. The backend team must confirm:

- Whether the flow is a backend redirect/callback flow or a browser SDK token exchange.
- The approved backend initiation/callback endpoint or callback contract.
- Google OAuth client ID, redirect URI, allowed origins, and environment configuration. No client secret may enter the frontend bundle.
- How state, nonce, PKCE, callback errors, user cancellation, and replay protection are handled.
- That the backend validates the provider response, maps or creates the user, regenerates the session, sets the HttpOnly cookie, and returns or redirects to a frontend route only after confirmation.
- The exact success response or callback behavior and safe error codes.

No Google endpoint or response format is hardcoded in the frontend because none has been provided yet.

## Apple authentication

The frontend adapter expects the same backend-confirmed `AuthSession` shape. The backend team must confirm:

- Whether the flow is a backend redirect/callback flow or a browser SDK token exchange.
- The approved backend initiation/callback endpoint or callback contract.
- Apple Services ID, team ID, key ID, redirect URI, allowed domains, and environment configuration. Apple private keys and client secrets must remain server-side.
- How state, nonce, PKCE, callback errors, cancellation, private relay emails, and replay protection are handled.
- How the backend validates the identity token/code, maps or creates the user, regenerates the session, sets the HttpOnly cookie, and returns or redirects to a frontend route only after confirmation.
- The exact success response or callback behavior and safe error codes.

No Apple endpoint or response format is hardcoded in the frontend because none has been provided yet.

## Session handling

The existing session behavior must remain authoritative:

- The backend establishes the authenticated session using the existing PostgreSQL-backed session mechanism.
- The browser receives only the opaque HttpOnly session cookie. It must use `Secure` in HTTPS environments and retain the approved SameSite policy.
- State-changing requests require the existing CSRF token endpoint and `x-csrf-token` header.
- The frontend retrieves the authenticated user through `GET /api/auth/me` and continues to use `AuthProvider`.
- Logout remains `POST /api/auth/logout`, including server-side session invalidation and CSRF handling.
- Provider callbacks must not put access tokens, ID tokens, OTPs, passwords, or secrets in query strings, localStorage, sessionStorage, logs, or frontend URLs.
- Generic external errors should not disclose account existence or provider details.

## Current implementation status

- Existing email/password login and registration remain connected to the current backend.
- Social buttons use a fail-closed adapter and display an unavailable message until configured.
- The OTP screen supports six-digit entry, paste, focus movement, resend cooldown, invalid/expired errors, and backend-confirmed completion.
- The adapter configuration functions are `configureSocialAuthAdapter` and `configureEmailVerificationAdapter` in `src/lib/`.
- Frontend coverage lives in `src/test/authFlows.test.tsx`: fail-closed social buttons, provider cancellation (silent return), backend authentication failure, loading/disabled provider states, successful session hand-off to `establishSession`, OTP paste and success hand-off, `OTP_INVALID`/`OTP_EXPIRED` feedback with digit clearing, resend cooldown restart from the server response, resend failure rendering, resend-in-flight submission blocking, registration initiation success (OTP screen, no direct registration call), registration initiation failure (error alert, no direct registration call), the preserved direct-registration fallback when verification is unavailable, and existing login success/failure/validation plus social-section presence on the login page.
- The backend developer must supply approved endpoint names and response schemas before those adapters are connected to network calls.
