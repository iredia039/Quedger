# Deployment Guide

Quedger has a Vercel multi-service configuration (`vercel.json`) and a Render backend Blueprint (`render.yaml`). Use either Vercel Services for the frontend and API on one domain or Vercel for the frontend with Render for the API. This guide prepares a **sandbox deployment**. It does not certify the application for production financial use or enable real payments.

## Before deploying

- Use synthetic data and a dedicated remote PostgreSQL database. Configure a migration identity separately from the least-privilege application identity.
- Set the frontend's exact public origin and backend's exact public origin. Use HTTPS on both.
- Do not paste credentials into Git, build logs, tickets, or chat. Set them in the platform's secret environment-variable settings.
- Keep Paystack unset to disable checkout initialization, or use a Paystack test key only. Live keys are rejected by the current implementation.
- Merchant subaccounts are enabled by default in production. Registration resolves and confirms a Nigerian bank account through Paystack, creates one subaccount per store, and retains only its Paystack subaccount code. Checkout sends NGN payments to that subaccount with a 0% platform share and the subaccount bearing Paystack processing fees.
- Paystack settlement follows the provider's settlement schedule; it is not an instant payout at the moment a charge succeeds. Paystack may hold a new subaccount's first settlement until manual verification. Quedger blocks checkout until Paystack reports the subaccount active and verified.
- Review the outstanding release blockers below before exposing a deployment to customers.

## Vercel multi-service project

`vercel.json` defines two services. Vercel Services are currently in Beta. The `backend` Express service receives `/api/*` and `/health`; the `frontend` Vite service receives all other paths. Both are public only through those top-level rewrites, on the same project domain. Vercel preserves the original request path when routing to a service, so Express continues to receive `/api/...` and `/health` unchanged. The existing React client uses relative `/api` and `/health` requests when `VITE_API_URL` is unset.

There are no service bindings in this configuration. The Vite app is static and makes browser requests to the same-domain public `/api` routes; it has no server-side service runtime to make a private bound call. The backend calls PostgreSQL and external Paystack/OpenRouter APIs, not another Vercel service. If a future service-to-service call is added, declare a caller-side binding and use its injected variable from function runtime code.

1. Import the repository root as one Vercel project. Keep the project root at the directory containing `vercel.json`; the service roots and workspace build commands are configured in that file.
2. Add backend environment values in Vercel project settings: `NODE_ENV=production`, `DATABASE_URL`, `DB_SSL=true`, a bounded `DB_POOL_MAX` sized against your database plan and Vercel instance count, `SESSION_SECRET`, `CORS_ORIGIN` set to the exact production HTTPS project/custom-domain origin, `CROSS_ORIGIN_COOKIES=false` for the same-origin frontend/API, and `PAYSTACK_CALLBACK_URL` set to `https://<project-domain>/api/checkout/paystack/callback`. Add `PAYSTACK_SECRET_KEY` only as a test key; live keys are rejected. `PAYSTACK_SUBACCOUNTS_REQUIRED` is always true in production. `VERCEL_URL` is injected by Vercel and is not a manually configured binding.
3. Configure the database URL for a remote TLS PostgreSQL service and test connectivity. Prefer the database provider's pooled connection endpoint for function-based workloads and size `DB_POOL_MAX` so `instances × pool size` stays within the database connection budget. Do not expose migration credentials to the running Vercel service. Vercel Services config has no release migration command, so run `pnpm db:migrate` from a controlled one-off CI/release environment with `MIGRATION_DATABASE_URL` and the required other config set, before directing traffic to a version that needs the migration.
4. The Vercel project origin and each deployment's `VERCEL_URL` are allowed by the backend CORS check. This supports the stable production origin and that deployment's preview URL without a wildcard CORS policy. Custom domains still need to be included in `CORS_ORIGIN`.
5. Set optional `AI_API_KEY`/`AI_MODEL` only if the assistant should call the provider; the deterministic fallback works without an API key.

`pnpm build` and JSON parsing passed for this configuration, but a Vercel Services deployment has not been run from this repository. The Vercel CLI could not be installed for local schema/build validation because npm registry downloads were repeatedly slow. Backend function packaging, PostgreSQL driver/session behavior in Vercel Functions, external database TLS, and migration procedure must be verified in a Vercel preview deployment before production traffic.

## Vercel frontend with Render backend

1. Import the repository with the project root at the repository root. `vercel.json` defines the workspace build command, static output, SPA rewrite, and security headers.
2. Set the build environment variable `VITE_API_URL` to the backend's public HTTPS origin, with no path or trailing slash (for example, `https://api.example.com`). This is public configuration embedded in the bundle; never put secrets in a `VITE_` variable.
3. Add the Vercel site's exact HTTPS origin to the backend `CORS_ORIGIN` value.
4. Use HTTPS preview and production domains. Avoid sharing preview deployments containing real customer data.

The frontend build no longer publishes JavaScript source maps. Theme initialization is loaded from a same-origin static script so the configured script CSP does not need `unsafe-inline`.

## Render backend

1. Create a Render PostgreSQL database and a restricted runtime database role, then create a separate migration role with the schema privileges required by the SQL migrations. Keep backups enabled and test a restore before using valuable data. Render's Blueprint intentionally does not provision a database or assume the default owner role is suitable for runtime.
2. Import the repository as a Render Blueprint and select `render.yaml`. The build runs from the monorepo root, installs from the checked-in pnpm lockfile, builds the shared package and backend, runs migrations in the release step, then starts the compiled backend.
3. Choose a paid web service plan if you want Render's `preDeployCommand` to run migrations automatically. On plans without pre-deploy commands, run `pnpm db:migrate` as a one-off release step with `MIGRATION_DATABASE_URL` set to the migration role; do not run migrations from every app instance.
4. Use the database's **external** connection string for both database roles, with its hostname intact. The backend requires TLS and validates the database certificate (`DB_SSL=true`); Render's internal PostgreSQL URL uses a self-signed certificate and does not work with this strict validation setting. If PostgreSQL external access is restricted by IP, allow the Render service's current outbound IP ranges. Keep the service and database in the Frankfurt region where practical; external PostgreSQL connections traverse the network and can add latency.
5. Set the Blueprint's prompted `CORS_ORIGIN` to the exact HTTPS origin of the frontend, without a trailing slash or path. The backend health check is `/health`; it reports 503 when PostgreSQL is unavailable. Render's HTTP health probe uses the service's internal HTTP hop, so only this read-only health endpoint is allowed over that hop. Application routes still require HTTPS.
6. Render terminates public TLS and forwards requests to the app over HTTP. The backend trusts one proxy hop, and the service listens on Render's `PORT`.

## Backend environment

Set these values in the backend service environment (not in frontend build settings):

| Variable | Deployment value |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | Set by Render; otherwise defaults to `3001` |
| `DATABASE_URL` | Render PostgreSQL external connection string for the restricted runtime identity |
| `MIGRATION_DATABASE_URL` | Separate migration-role connection string, used only by `pnpm db:migrate`; the normal service pool continues to use `DATABASE_URL` |
| `DB_SSL` | `true`; the external database certificate must validate |
| `DB_POOL_MAX` | Blueprint defaults to 5; keep total connections within the database limit across all instances and migration jobs |
| `SESSION_SECRET` | Unique random value of at least 32 characters; generate with `openssl rand -base64 48` |
| `CORS_ORIGIN` | Exact HTTPS frontend origin(s), comma-separated, no paths |
| `CROSS_ORIGIN_COOKIES` | `true` for the separate Vercel frontend and Render API; `false` for the same-origin Vercel multi-service deployment |
| `PAYSTACK_CALLBACK_URL` | `https://<render-api-host>/api/checkout/paystack/callback` |
| `PAYSTACK_SECRET_KEY` | Test secret key (`sk_test_...`) required for merchant subaccount onboarding and checkout; live keys are rejected |
| `PAYSTACK_SUBACCOUNTS_REQUIRED` | `true` in production (default); set `true` in test environments to exercise merchant bank onboarding |
| `PAYSTACK_WEBHOOK_SECRET` | Paystack webhook signing secret (`whsec_...`) for timestamped `Paystack-Signature` validation; keep blank only while using the legacy signed header |
| `AI_API_KEY` | Optional server-side provider key; omit to use deterministic fallback responses |
| `AI_MODEL` / `AI_MAX_TOKENS` | Optional model and response budget |
| `ANALYTICS_TIMEZONE` | Optional IANA timezone; defaults to `Africa/Lagos` |

The checked-in `packages/backend/.env.example` contains local-only defaults. Do not copy those HTTP origins or `DB_SSL=false` into production. `packages/frontend/.env.example` contains only the public API-origin placeholder. Set secrets in Render's service environment; do not put secret values in `render.yaml` or browser-facing `VITE_` variables. With subaccounts required, omitting `PAYSTACK_SECRET_KEY` intentionally blocks registration payout setup and checkout.

## Database migration and rollback

The Render Blueprint runs `pnpm db:migrate` before deployment using `MIGRATION_DATABASE_URL`. The migration runner falls back to `DATABASE_URL` for local development, so production must set the migration URL explicitly to preserve privilege separation. Do not run schema migrations in every app instance at startup. Keep a verified backup before schema changes; rollback migration files are not a substitute for restoring and validating a backup. The app needs only runtime table privileges after migration; avoid granting schema-owner privileges to the runtime user.

For Paystack webhooks, prefer the current timestamped `Paystack-Signature` header and configure its `whsec_...` signing secret. The backend validates the timestamp within a five-minute window and checks the HMAC against the unmodified raw request body. The older `x-paystack-signature` format remains a compatibility fallback while Paystack sends it. Configure and verify separate test/live endpoints and signing secrets in Paystack; this repository currently accepts test secret keys only. In production mode, a successful webhook must also contain the same Paystack subaccount code that was snapshotted when the transaction was initialized.

Before changing or rolling back a deployed schema, confirm that the previous application version remains compatible. Migration and recovery procedures have not been exercised against a production-sized database.

## Deployment verification

After deployment:

1. Confirm `/health` returns HTTP 200 and `services.database` is `ok`.
2. Confirm the frontend loads from HTTPS and API requests target the configured HTTPS backend origin.
3. Confirm a plaintext request to an application route is rejected and the HTTPS response has HSTS/security headers. `/health` is intentionally exempt from the HTTPS gate for Render's private readiness probe and contains no secrets or customer data.
4. Register a synthetic merchant, sign in, create a synthetic product, and confirm store isolation with a second account.
5. If testing checkout, use Paystack test credentials. Verify that the test subaccount is active and verified in Paystack, then verify payment through the backend webhook. Browser redirects are not payment evidence.
6. Confirm no secret value appears in the frontend bundle, responses, or logs. Keep secrets in the platform settings and rotate any value accidentally exposed.
7. Confirm database backups and a restore procedure before storing valuable data.

## Release blockers and limits

This project is not ready for production financial use. Before production exposure, complete and independently review at least the following:

- Email verification and a secure recovery flow are not implemented.
- MFA enrollment, challenge, recovery, and enforcement for sensitive account changes are not implemented.
- Browser-side request signing is not an available security boundary: any browser-held signing secret can be read by the client. Use a standard asymmetric device-authentication design only if a concrete threat model requires it. HTTPS and CSRF are the current request protections.
- Login, assistant, and checkout rate limits use per-process memory and are not shared or durable across replicas. Use a shared store before horizontal scaling.
- Paystack is test-key only. Subaccount onboarding and split routing are implemented, but have not been exercised against Paystack from this environment. Live credentials, production webhook delivery, reconciliation, refunds, and live-money security review are not configured.
- A Paystack timeout during subaccount creation can leave a provider-side subaccount without a Quedger store record. The request includes the Quedger store ID as provider metadata for reconciliation, but the provider API does not offer an idempotency key for subaccount creation. Check/reconcile provider subaccounts before retrying an ambiguous registration.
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

## Merchant subaccount implementation checks (2026-11-29)

- `pnpm build` passed for shared, backend, and frontend packages.
- Focused mocked backend tests passed for Paystack bank filtering, account resolution, subaccount creation payload, split initialization, active/verified gating, and webhook signature validation (2 suites / 9 tests).
- `git diff --check` passed. No live or sandbox Paystack API call was made; registration, provider account verification, provider settlement timing, and webhook delivery still require a Paystack test account and a publicly reachable test deployment.
- Migration `0010_merchant_paystack_subaccounts` has not been applied to a hosted database. Apply it through the Render migration release step before serving the new backend.
- Because Paystack's create-subaccount endpoint has no idempotency key, manually reconcile provider subaccounts using their Quedger store ID metadata after an ambiguous timeout before retrying registration.

## Render preparation checks (2026-11-29)

- `render.yaml` parsed successfully with PyYAML. `pnpm install --frozen-lockfile` completed without changing the lockfile.
- `pnpm build` passed for shared, backend, and frontend packages.
- A production-mode local probe confirmed plain HTTP application routes return `426 HTTPS_REQUIRED`, while `/health` remains probeable and returns `503` when the configured database is unreachable. The health route runs before CORS and database-backed session middleware so it can report database readiness reliably.
- Frontend tests passed (45 tests). Backend tests were attempted using synthetic local database credentials but could not run successfully because the configured local PostgreSQL server rejected those credentials (159 failures; 52 passed). No existing database credentials were inspected or changed.
- No Render Blueprint sync/deploy, Render PostgreSQL TLS connection, real migration, frontend domain/CORS handshake, Paystack subaccount or webhook, or backup/restore was performed. Those must be checked in the Render account before treating the service as deployable.
