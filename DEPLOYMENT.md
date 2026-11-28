# Deployment Guide

Quedger has Vercel (frontend) and Railway (backend) build manifests. This guide prepares a **sandbox/demo deployment**. It does not certify the application for production financial use or enable real payments.

## Before deploying

- Use synthetic data and a dedicated remote PostgreSQL database. Configure a migration identity separately from the least-privilege application identity.
- Set the frontend's exact public origin and backend's exact public origin. Use HTTPS on both.
- Do not paste credentials into Git, build logs, tickets, or chat. Set them in the platform's secret environment-variable settings.
- Keep Paystack unset to disable checkout initialization, or use a Paystack test key only. Live keys are rejected by this demo.
- Review the outstanding release blockers below before exposing a deployment to customers.

## Vercel frontend

1. Import the repository with the project root at the repository root. `vercel.json` defines the workspace build command, static output, SPA rewrite, and security headers.
2. Set the build environment variable `VITE_API_URL` to the backend's public HTTPS origin, with no path or trailing slash (for example, `https://api.example.com`). This is public configuration embedded in the bundle; never put secrets in a `VITE_` variable.
3. Add the Vercel site's exact HTTPS origin to the backend `CORS_ORIGIN` value.
4. Use HTTPS preview and production domains. Avoid sharing preview deployments containing real customer data.

The frontend build no longer publishes JavaScript source maps. Theme initialization is loaded from a same-origin static script so the configured script CSP does not need `unsafe-inline`.

## Railway backend

1. Deploy the repository root using the checked-in Railway/Nixpacks configuration. The build creates the shared package and backend; the start command runs the compiled backend.
2. Configure the environment variables below in Railway. The backend rejects production startup when critical values are missing, placeholders, or use local HTTP/database settings.
3. Use Railway's private network for PostgreSQL where available, with TLS enabled and certificate verification. Provision the schema using the migration identity before starting the app.
4. Set the service health check to `/health`. It returns `503` when PostgreSQL is unavailable, preventing an unusable instance from being marked ready.
5. The service listens on the platform-provided `PORT`. TLS terminates at the hosting edge; the edge must overwrite forwarded-protocol headers. The backend trusts one proxy hop and rejects requests it sees as plaintext.

## Backend environment

Set these values in the backend service environment (not in frontend build settings):

| Variable | Deployment value |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | Set by Railway; otherwise defaults to `3001` |
| `DATABASE_URL` | Remote PostgreSQL URL. For a one-off migration job, use the migration identity; for the running service, use the restricted runtime identity. |
| `DB_SSL` | `true`; the database certificate must validate |
| `DB_POOL_MAX` | Set to fit the database connection budget across all app instances |
| `SESSION_SECRET` | Unique random value of at least 32 characters; generate with `openssl rand -base64 48` |
| `CORS_ORIGIN` | Exact HTTPS frontend origin(s), comma-separated, no paths |
| `CROSS_ORIGIN_COOKIES` | `true` for the separate Vercel frontend and Railway API |
| `PAYSTACK_CALLBACK_URL` | `https://<backend-host>/api/checkout/paystack/callback` |
| `PAYSTACK_SECRET_KEY` | Leave blank to disable Paystack, or set a test key (`sk_test_...`) only |
| `AI_API_KEY` | Optional server-side provider key; omit to use deterministic fallback responses |
| `AI_MODEL` / `AI_MAX_TOKENS` | Optional model and response budget |
| `ANALYTICS_TIMEZONE` | Optional IANA timezone; defaults to `Africa/Lagos` |

The checked-in `packages/backend/.env.example` contains local-only defaults. Do not copy those HTTP origins or `DB_SSL=false` into production. `packages/frontend/.env.example` contains only the public API-origin placeholder.

## Database migration and rollback

Run `pnpm db:migrate` as a one-off release step with the migration database identity before the new application version receives traffic. Do not run schema migrations in every app instance at startup. Keep a verified backup before schema changes; rollback migration files are not a substitute for restoring and validating a backup. The app needs only runtime table privileges after migration; avoid granting schema-owner privileges to the runtime user.

Before changing or rolling back a deployed schema, confirm that the previous application version remains compatible. Migration and recovery procedures have not been exercised against a production-sized database.

## Deployment verification

After deployment:

1. Confirm `/health` returns HTTP 200 and `services.database` is `ok`.
2. Confirm the frontend loads from HTTPS and API requests target the configured HTTPS backend origin.
3. Confirm a plaintext backend request is rejected and the HTTPS response has HSTS/security headers.
4. Register a synthetic merchant, sign in, create a synthetic product, and confirm store isolation with a second account.
5. If testing checkout, use Paystack test credentials and verify payment through the backend webhook. Browser redirects are not payment evidence.
6. Confirm no secret value appears in the frontend bundle, responses, or logs. Keep secrets in the platform settings and rotate any value accidentally exposed.
7. Confirm database backups and a restore procedure before storing valuable data.

## Release blockers and limits

This project is not ready for production financial use. Before production exposure, complete and independently review at least the following:

- Email verification and a secure recovery flow are not implemented.
- MFA enrollment, challenge, recovery, and enforcement for sensitive account changes are not implemented.
- Browser-side request signing is not an available security boundary: any browser-held signing secret can be read by the client. Use a standard asymmetric device-authentication design only if a concrete threat model requires it. HTTPS and CSRF are the current request protections.
- Login, assistant, and checkout rate limits use per-process memory and are not shared or durable across replicas. Use a shared store before horizontal scaling.
- Paystack is sandbox/test only. Merchant-specific settlement, production webhooks, reconciliation, refunds, and live-money security review are not configured.
- No independent penetration test, representative load test, full keyboard/screen-reader audit, or production backup-restore test has been performed. The millions-of-users target is unmeasured.

The deployment manifests are operational templates, not evidence of production readiness. Do not enable live payments or use real customer data until these release blockers and applicable compliance requirements are resolved.

## Preparation checks (2026-11-22)

- `env VITE_API_URL=https://api.example.com pnpm build` passed. The API origin was a build-time placeholder, not a deployed service.
- `pnpm test` passed: backend 10 suites / 211 tests and frontend 45 tests.
- `pnpm audit --prod` reported no known vulnerabilities.
- The compiled production app rejected a plaintext request with `426 HTTPS_REQUIRED` using synthetic environment values.
- Both local development services responded successfully; backend health reported the database as `ok`.
- `git diff --check` and Vercel/Railway manifest JSON parsing passed. No `.env` files are tracked by Git.
- `pnpm lint` could not run because ESLint is not installed in this workspace.

No external Vercel/Railway deployment, production database TLS handshake, domain/CORS configuration, webhook delivery, backup restore, or production-sized load test was performed.
