# Security and UI Quality Standards

These requirements apply to every stage of Quedger. They take priority over convenience, visual shortcuts and delivery speed.

## A. Security-first engineering

Treat Quedger as a fintech-style demonstration application. Apply secure engineering practices from the beginning, while clearly documenting that the demo is not certified or ready for production financial use.

### Authentication and sessions
- Use a well-maintained authentication implementation and secure password hashing such as Argon2id or appropriately configured bcrypt.
- Protect sessions against theft and fixation. If using cookies, configure HttpOnly, Secure in HTTPS environments, and an appropriate SameSite policy.
- Implement session expiration, logout invalidation, and sensible login rate limiting.
- Use generic authentication errors where revealing account existence could create risk.
- Never store passwords, session secrets, or authentication tokens in browser localStorage.
- Do not implement custom cryptography or invent authentication protocols.

### Authorization and data isolation
- Enforce authentication, role authorization, and store ownership on the backend for every protected operation.
- Deny access by default. Grant only the minimum permissions required.
- Never rely on hidden buttons, frontend route guards, or client-provided role claims as security controls.
- Prevent insecure direct object reference vulnerabilities by verifying ownership of each requested resource.
- Test cross-store access, privilege escalation and unauthorized requests.

### API and application security
- Validate request bodies, query parameters, path parameters, types, lengths, quantities and allowed values on the server.
- Use parameterized database queries or a safe ORM. Never concatenate untrusted input into SQL.
- Configure a restrictive Content Security Policy where practical, appropriate security headers, CORS allowlists, and request-size limits.
- Protect cookie-authenticated state-changing endpoints against CSRF.
- Prevent reflected, stored and DOM-based XSS through safe rendering and output handling.
- Prevent SSRF, unsafe redirects, path traversal, mass assignment and unsafe object deserialization where applicable.
- Apply sensible rate limits to authentication, checkout, QR validation, AI requests and other abuse-prone endpoints.
- Do not expose stack traces, secrets, sensitive database details or internal configuration in client-facing errors.
- Avoid logging passwords, authentication tokens, full payment credentials or unnecessary personal information.
- Use generic errors externally and useful, redacted diagnostic logs internally.

### Database and secrets
- Use least-privilege database credentials. Separate migration privileges from normal application privileges where practical.
- The runtime database role must not have unnecessary schema-altering privileges.
- Use migrations, foreign keys, unique constraints, appropriate indexes and transactions.
- Never commit `.env` files, API keys, passwords or private credentials. Maintain `.env.example` with placeholders only.
- Verify that secret files are ignored by Git, without assuming `.gitignore` alone provides protection.
- Use synthetic data for development and demonstrations.
- Document backup, recovery and data-retention limitations where applicable.

### Payment and QR-code integrity
- Clearly label payments as simulated throughout this demo.
- Generate payment requests on the backend using unpredictable, sufficiently strong tokens.
- Bind each request to the correct store, order, amount, currency, expiry and payment state.
- Never trust a browser redirect, screenshot, QR scan or client-submitted payment status as proof of payment.
- Validate every transition through a dedicated backend payment workflow.
- Use database transactions and idempotency controls to prevent duplicate successful payments.
- Prevent amount tampering, expired-request reuse, cross-store payment access and replay attacks.
- Do not expose reusable payment secrets or unnecessary personal information in QR payloads.
- Keep order state separate from payment state.
- Never claim that simulated payments transfer real funds.
- Before any future real-money integration, require a proper payment-provider integration, signature-verified webhooks, reconciliation, refund handling and a separate security review.

### AI isolation and safety
- The AI assistant is strictly read-only.
- Do not provide AI tools for database writes, SQL execution, shell commands, payment confirmation or data-mutating API endpoints.
- Route questions through a server-side allowlisted analytics interface.
- Calculate revenue, rankings, date ranges and comparisons deterministically in application code.
- Treat user questions, retrieved data and model output as untrusted input.
- Defend against prompt injection and attempts to access another merchant's data.
- Validate model output before displaying it and prevent unsafe rendering.
- Enforce tenant authorization before retrieving analytics or sending information to an AI provider.
- Minimize the data sent to external AI services.
- If AI fails, is disabled or has no API key, use deterministic plain-text fallback responses.
- AI output must never determine authoritative payment status or execute business actions.

### Testing and dependency security
- Add tests for authentication, authorization, ownership, input validation, payment integrity and AI read-only restrictions.
- Test important negative cases, not just successful workflows.
- Use maintained, compatible dependencies and review newly introduced packages.
- Run available dependency vulnerability checks and static analysis tools where practical.
- Fix high-risk vulnerabilities introduced by the implementation before declaring a stage complete.
- Never claim that the application is secure merely because its tests pass.
- Document unverified controls, unresolved vulnerabilities and limitations honestly.
- Do not expose the running application publicly or use real customer data without a separate deployment and security review.

## B. Premium UI and user experience standards

Quedger should feel like a thoughtfully designed, modern financial technology product. It must be visually consistent, accessible and easy for first-time users.

### Visual design
- Establish a coherent design system with a restrained color palette, typography scale, spacing system, border radii, shadows and reusable components.
- Aim for a premium, trustworthy and modern visual identity rather than a generic admin template.
- Use strong visual hierarchy, readable text, balanced whitespace and consistent alignment.
- Avoid excessive gradients, unnecessary animations, clutter, excessive rounded cards and decorative elements that do not improve usability.
- Use meaningful icons consistently and pair unfamiliar icons with accessible labels.
- Use realistic synthetic store data rather than meaningless placeholder text throughout the finished demo.

### User experience
- Design clear, predictable navigation for merchants, customers and administrators.
- Make the most important actions easy to find.
- Keep payment amounts, merchant identity, order references and payment states unmistakably clear.
- Use explicit labels for pending, successful, failed, cancelled and expired payments.
- Show loading, empty, success, validation-error and recovery states for important workflows.
- Provide clear confirmation screens for consequential actions.
- Prevent accidental duplicate submissions and communicate when an operation is still processing.
- Keep forms concise, explain validation errors beside the relevant fields and preserve user input when safe.
- Use plain language and do not rely on color alone to communicate status.
- Do not sacrifice security or clarity to make the interface look impressive.

### Responsive design and accessibility
- Support mobile, tablet and desktop layouts.
- Design the QR checkout experience for mobile devices and the merchant dashboard for both desktop and mobile.
- Use semantic HTML, accessible form labels, keyboard navigation, visible focus states and appropriate contrast.
- Provide accessible names for interactive controls and meaningful alternative text for informative images.
- Respect reduced-motion preferences.
- Avoid hover-only interactions and test layouts at narrow viewport widths.
- Aim for WCAG 2.2 AA accessibility practices where applicable.

### Reusable implementation
- Build reusable buttons, inputs, dialogs, tables, status indicators, navigation elements and feedback components.
- Keep business logic separate from presentation.
- Avoid giant components and unnecessary duplicated UI code.
- Use consistent design tokens instead of scattering arbitrary colors and spacing values throughout the application.
- Use a consistent icon library and established component patterns.
- Keep animations subtle, purposeful and performant.

## C. Mandatory stage-completion gate

Before declaring any daily stage complete:

1. Review the implementation against the security requirements relevant to that stage.
2. Run applicable automated tests, build checks and available security checks.
3. Verify important failure paths and unauthorized access scenarios.
4. Inspect the UI at mobile and desktop widths.
5. Check keyboard accessibility and clear feedback for user actions.
6. Fix issues introduced by the changes.
7. Document any remaining defects, untested controls or limitations in README.md.
8. Report the actual checks performed and their results.

Do not falsely claim complete security, production readiness, accessibility compliance or successful testing without evidence.

If a security requirement conflicts with a requested feature, do not silently weaken the control. Explain the conflict and implement the safest reasonable approach.
## UPDATED PRODUCT AND PAYMENT RULES

Quedger is evolving from a simulated-payment demo into an AI-assisted store-management app that may integrate with Paystack. These rules override earlier demo-only payment assumptions where they conflict. Do not assume that real Paystack payments are already configured or enabled.

### Paystack and payment authority

- Paystack is the payment processor. Quedger's backend is responsible for validating and recording payment status using trusted Paystack server-side verification and/or verified webhook events.
- The AI assistant must never initiate, approve, verify, confirm, reverse, or modify a payment. It may read and explain payment records that the backend has already verified.
- Never treat a QR scan, customer claim, screenshot, frontend callback, or browser redirect as proof of payment.
- QR codes must identify a server-created payment request or trusted checkout URL. The backend must retrieve authoritative order details; never trust amount, currency, merchant, or order details supplied by the QR scanner or client.
- Bind each payment request to the intended merchant/store, order, amount, currency, expiry, and unique reference. Validate these on the backend.
- Verify Paystack events according to its current documented security requirements. Protect webhook handling against forged events, replay, duplicate delivery, and mismatched references or amounts.
- Use idempotent payment processing and safe database transactions. A duplicate verified event must not create duplicate sales or deduct inventory twice.
- Keep payment status, order status, and inventory movements distinct and auditable. Define when stock is reserved and when it is deducted; handle failed, pending, expired, and successful payments consistently.
- Confirm the intended Paystack merchant settlement model before implementation. Do not assume funds automatically route to each store owner; merchant accounts, subaccounts, or other Paystack configuration may be required.
- Keep Paystack secret keys server-side, out of frontend bundles, logs, screenshots, and Git. Use environment variables and placeholders in `.env.example`.
- Until real credentials, merchant configuration, and secure testing are available, use a clearly labelled sandbox/test integration or simulated flow. Never claim real payments are enabled when they are not.

### AI assistant permissions

- The AI may summarize and explain verified sales, payment statuses, transaction history, and inventory information.
- The AI may help draft purchase orders for merchant review. Drafts must be clearly marked as drafts.
- The AI must not send, submit, approve, or place purchase orders; contact suppliers; or make purchases without a separate, explicitly approved workflow.
- Low-stock alerts must be based on deterministic backend rules using recorded stock levels and merchant-configured thresholds. The AI may phrase or summarize those alerts, but must not be the source of truth for stock quantities or thresholds.
- The AI must not directly write to the database or invoke mutation endpoints. Any inventory adjustment, sale recording, or payment-state change must be performed by authorized backend business logic, not by AI output.
- The AI must describe a payment as successful only when the backend supplies a verified successful status. Otherwise it must clearly say pending, failed, or unverified.
- Treat AI responses as untrusted presentation text. Never use an AI-generated statement as authorization or evidence that a payment, sale, inventory adjustment, or purchase order occurred.

### Product experience and documentation

- Clearly distinguish verified payment status from AI-generated explanations.
- Show useful pending, failed, expired, and successful payment states.
- Label sandbox transactions and synthetic demo data so they cannot be mistaken for real money or real customer activity.
- Update the README and relevant product documentation whenever payment architecture, AI permissions, inventory behavior, or demo/production status changes.
- Before enabling real payments, document the required Paystack account setup, webhook configuration, secrets, testing procedure, and unresolved compliance/security limitations.
## SCALABILITY AND RELIABILITY REQUIREMENTS

Quedger must be designed for long-term growth, with a target architecture capable of scaling toward millions of registered users. This is a design goal, not a claim of proven capacity.

Before implementing any stage:

1. Read `AGENTS.md` and `README.md` completely.
2. Inspect the current architecture and preserve working functionality.
3. Identify scalability, security, reliability, and data-integrity implications of the assigned work.
4. Implement only the current stage and necessary supporting changes. Do not redesign the entire application without evidence that a change is necessary.

### Architecture

- Prefer a modular monolith with clear domain boundaries and interfaces while the project is young. Do not introduce microservices without a demonstrated need.
- Keep business logic separate from HTTP controllers, database access and external providers.
- Keep application instances stateless wherever practical so horizontal scaling is possible.
- Avoid in-memory state as the source of truth for sessions, payments, inventory, jobs or other data that must survive restarts.
- Keep configuration externalized and secrets out of source control.
- Design interfaces so future infrastructure changes do not require rewriting business logic.

### Database and data integrity

- Use appropriate database constraints, indexes, foreign keys, transactions and connection pooling.
- Design queries and pagination for growing datasets. Avoid unbounded queries and unnecessary N+1 queries.
- Use safe, versioned database migrations that preserve existing data.
- Make payment processing, inventory changes and other critical operations safe against duplicate requests and concurrent execution.
- Never solve a database bottleneck by adding caching without understanding data consistency and invalidation requirements.
- Document backup, restore, retention and migration considerations.

### Reliability and performance

- Apply timeouts, bounded retries with backoff, and appropriate failure handling to external requests.
- Avoid unbounded background work and uncontrolled resource consumption.
- Use queues for suitable long-running or retryable work when justified by the architecture.
- Make health checks, structured logging, error monitoring and useful operational metrics part of the design.
- Plan for dependency failures, restarts, traffic spikes and graceful degradation.
- Keep critical payment and inventory operations independent of optional AI functionality.
- Do not add infrastructure solely to appear scalable; explain its concrete purpose and operational cost.

### Payments and merchant data

- The backend and trusted Paystack verification are the source of truth for payment status.
- Validate webhook signatures and payment references, amounts, currencies and applicable order/store associations.
- Make webhook processing idempotent and safe against replay, duplicate delivery and concurrent processing.
- Apply merchant/store authorization checks on every protected data operation.
- AI must remain read-only and must never confirm, authorize, reverse or modify payments.

### Testing and capacity

- Add automated tests for authorization, ownership isolation, concurrent updates, idempotency and failure cases where relevant to the assigned stage.
- Run existing tests and builds after changes.
- Introduce repeatable load tests as core features become available. Measure throughput, latency, error rates, database load and resource usage.
- Never claim support for millions of users or production readiness without representative performance tests and documented infrastructure assumptions.

### Documentation and Git

- Update `README.md` after each stage with the actual architecture, setup, environment variables, commands, tests, limitations and relevant operational decisions.
- Document infrastructure requirements and remaining scaling risks honestly.
- Never commit, push, amend commits, reset history or change Git history. The project owner handles all Git operations.
- At the end of each stage, report changes, test results, risks, bottlenecks and recommended next steps.
## Paystack Integration and Payment Security Rules

These rules are mandatory for all current and future Quedger development stages.

### 1. Environment Variables and Secrets
- Keep `PAYSTACK_SECRET_KEY` exclusively on the backend.
- Never expose secret keys in frontend code, browser bundles, API responses, logs, screenshots, Git commits, or public documentation.
- Use `PAYSTACK_PUBLIC_KEY` only where required by the chosen integration.
- Store credentials in environment variables and ensure `.env` files containing secrets are excluded from Git.
- Provide a safe `.env.example` containing variable names and placeholder values only.
- Never ask the user to paste secret keys into source code or public chats.
- Fail safely with a clear server-side configuration error when required credentials are missing.
- Use Paystack test keys for development until live integration is explicitly authorized and properly configured.

### 2. Payment Initialization
- Initialize transactions exclusively through trusted backend code.
- Calculate the payable amount on the server using validated order and product data.
- Never trust an amount, currency, discount, store ID, or payment status supplied by the frontend.
- Store all Quedger payment amounts using an exact monetary representation. Never use floating-point arithmetic as the source of truth for money.
- Store currency explicitly and default Quedger transactions to NGN.
- Convert amounts to Paystack's required minor units exactly once, according to its current API documentation.
- Generate unique transaction references and associate every transaction with the correct order, customer, and store.
- Validate customer email, order state, product availability, amount, currency, and ownership before initialization.
- Handle network timeouts and ambiguous provider responses safely. Do not blindly create duplicate transactions.

### 3. QR Checkout Security
- Generate QR codes from valid checkout URLs associated with backend-created payment requests.
- Use opaque, unpredictable references or secure checkout identifiers. Never place secret keys or sensitive customer information in QR codes.
- A QR scan, checkout page visit, screenshot, redirect, or customer claim must never be treated as proof of payment.
- Do not expose another customer's order or payment details through a checkout reference.
- Enforce expiration, valid order states, and appropriate access controls where supported by the checkout design.

### 4. Payment Verification
- Verify payment through a trusted backend-to-Paystack API request and/or a properly validated Paystack webhook.
- Never rely solely on frontend callbacks or redirect query parameters.
- Validate the transaction reference, expected amount, currency, associated order, and successful provider status before marking an order as paid.
- Do not allow one transaction to pay multiple orders or one order to be fulfilled repeatedly.
- Keep order status and payment status as separate fields or clearly separated state models.
- Handle pending, successful, failed, abandoned, and expired payments explicitly.
- Never fabricate successful payment responses or bypass verification to make a demo appear functional.

### 5. Webhooks and Idempotency
- Validate Paystack webhook signatures using the official documented verification method and the server-side secret.
- Reject invalid signatures.
- Handle duplicate webhook deliveries safely and make processing idempotent.
- Record processed events or otherwise enforce durable deduplication.
- Use database transactions and appropriate constraints to prevent concurrent payment processing from creating inconsistent state.
- Acknowledge webhooks according to Paystack's documented requirements and perform reliable processing without losing valid events.
- Do not claim webhook support exists unless it has actually been implemented and tested.

### 6. Inventory and Order Integrity
- Never decrement inventory simply because checkout was initialized or a QR code was scanned.
- Apply inventory changes only at the explicitly defined, trusted order transition, after payment is verified.
- Ensure inventory changes occur no more than once per order, including under concurrent requests and duplicate webhook deliveries.
- Use database transactions, conditional updates, or appropriate locking to prevent overselling.
- Preserve an auditable record of payment and inventory state transitions.
- Handle refunds, cancellations, and reversals through explicit, authorized workflows; never assume a successful payment can be reversed automatically.

### 7. Payment Provider and Settlement Boundaries
- Treat Paystack as the payment provider, not as a source of unrestricted application authority.
- Do not assume that a successful transaction automatically settles funds into every merchant's account.
- Do not implement merchant split payments or subaccounts without an explicit, verified business requirement and the required provider configuration.
- Keep live payments disabled until the owner explicitly authorizes the transition and all required production safeguards are verified.
- Never claim that real payments, merchant settlements, refunds, or webhook delivery work unless the corresponding configuration and behavior have been verified.

### 8. Card Data and Compliance
- Prefer Paystack-hosted checkout so Quedger does not directly collect or store raw card numbers, CVVs, PINs, or other sensitive authentication data.
- Never store card security codes or payment authentication secrets.
- Do not log sensitive payment credentials or unnecessary customer payment information.
- Follow Paystack's current documentation and applicable security and compliance requirements.

### 9. Testing Requirements
- Test successful, failed, pending, abandoned, and expired payment scenarios.
- Test invalid signatures, duplicate webhooks, repeated verification requests, network timeouts, and mismatched references, amounts, currencies, orders, and stores.
- Test concurrent payment events and ensure inventory is not updated twice.
- Use provider test mode and documented test credentials.
- Mock provider responses only in automated tests where appropriate; never present mocked results as proof of a successful real provider transaction.
- Run relevant tests and build checks after payment-related changes.
- Report which tests actually ran, their results, and any remaining security gaps.

### 10. Required Development Workflow
- Read `AGENTS.md` and `README.md` completely before starting every assigned task.
- Inspect the existing architecture before changing payment-related code.
- Prefer small, testable changes that preserve existing authentication, authorization, and store isolation.
- Never disable security controls to make a payment demo work.
- Never commit changes or modify Git history unless explicitly authorized.
- Update `README.md` whenever setup requirements, environment variables, payment behavior, or test procedures change.
- Clearly distinguish implemented functionality, tested functionality, and outstanding work.
- Never claim that Quedger is production-ready or proven to support millions of users without appropriate evidence.
