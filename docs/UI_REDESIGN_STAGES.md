# UI Redesign — Stage Progress Log

This file records each completed UI redesign stage: what changed, why, verification results, and what remains.

Branch: `feat/ui-test`
Reference spec: `Quedger_UI_Redesign_Agent_Prompt_Stages.md`

---

## Stage 1 — Design tokens, app shell, navigation and responsive foundation

**Completed:** 2026-12-06
**Commit:** `47ce789`
**Status:** ✅ Done

### Objective

Establish the shared visual foundation — design tokens, component primitives, authenticated app shell, sidebar navigation, and topbar — matching the Figma visual direction without touching any page content, API calls, or business logic.

### Files changed

| File | Summary of change |
|---|---|
| `packages/frontend/tailwind.config.js` | Added `nav.*` sidebar color tokens, spacing tokens (`sidebar` 240 px, `topbar` 56 px, `ctrl-sm/md/lg` heights), sidebar shadow tokens, `ctrl` border-radius |
| `packages/frontend/src/styles/global.css` | Added `card-flush`, `select`, `field-error`, `btn-icon`, `table`/`table-wrapper`, `page-header`/`page-title`/`page-subtitle`, `metric-card`/`metric-label`/`metric-value`/`metric-note`, `alert-{error,warning,info,success}`, `divider`; extended badge classes with `badge-paid`, `badge-awaiting_payment`, `badge-out_of_stock`, `badge-inactive`, `badge-critical`, `badge-warning`, `badge-info`; dark body switched to `bg-slate-950`; scroll bar height 3 px → 2 px |
| `packages/frontend/src/components/layout/Sidebar.tsx` | Rewrote from dark (`bg-slate-900`) to white/light surface (`bg-white`) with hairline right border; `h-topbar` brand area; blue left-border active indicator using CSS `::before`; `nav.*` token classes for active/hover/text in both light and dark modes; mobile overlay uses `backdrop-blur-sm`; footer spacer for FAB clearance |
| `packages/frontend/src/components/layout/Topbar.tsx` | `h-16` → `h-topbar` (56 px); gap tightened to `gap-1.5`; search button uses `h-ctrl-md`; dark mode border updated to `border-slate-800`; user menu dropdown uses `bg-slate-900`/`border-slate-800` for consistency |
| `packages/frontend/src/components/layout/AppLayout.tsx` | Main content area wrapped in `max-w-screen-xl mx-auto` with `px-4 py-5 lg:px-8 lg:py-6` padding; `Outlet` renders inside constrained wrapper |
| `packages/frontend/src/components/ui/StatusBadge.tsx` | All status keys now reference CSS token class names instead of inline Tailwind strings; `AnyStatus` type extended with `out_of_stock`, `inactive`, `critical`, `warning`, `info`; `LABELS` map extended to match |

### Design decisions

- **Light sidebar:** The Figma redesign shows a white sidebar with muted slate text and a blue left-border active indicator, replacing the previous dark `bg-slate-900` sidebar. Both light and dark themes are fully supported via `dark:` variants on `nav.*` tokens.
- **Token-first approach:** All new sidebar colours are defined as Tailwind config tokens (`nav.*`), not hardcoded inline. This keeps the token system consistent and makes future theme adjustments a single-file change.
- **`card` vs `card-flush`:** A `card-flush` variant was added for tables and components that manage their own internal padding (overflow containers, etc.), avoiding double-padding issues.
- **No page content touched:** Only shell/foundation files were changed. All page components (`DashboardPage`, `ProductsPage`, etc.) remain exactly as they were.
- **No backend changes:** Zero changes to `packages/backend` or `packages/shared`.

### Verification

```
Command: pnpm --filter @quedger/frontend test --run
Result:  3 test files, 45/45 tests passed — no regressions

Command: pnpm --filter @quedger/frontend build
Result:  tsc --noEmit clean, 99 modules, build in ~6.7 s

Command: git diff --stat HEAD -- packages/backend packages/shared
Result:  (empty — zero backend/shared changes)
```

### Pre-existing baseline (unchanged)

- 45/45 frontend tests passed before this stage.
- Build was clean before this stage.
- No ESLint toolchain is installed in the workspace (`pnpm lint` not runnable) — this is a pre-existing limitation documented in `README.md`.

### Known limitations / follow-up for later stages

- Individual page layouts (Dashboard, Products, Orders, etc.) still use their original markup — they will be updated in Stages 2–5.
- The `before:` pseudo-element active indicator on sidebar nav links uses Tailwind's `before:` variant. This requires Tailwind's JIT mode (enabled by default in v3+) and the `content-['']` default. If a future Tailwind upgrade changes pseudo-element handling, the sidebar active state should be re-tested.
- Font loading: Inter is declared in the Tailwind font stack but relies on the host system or an existing font import. No new font dependency was introduced. If Inter is not available on a given device, the system sans-serif fallback is used.

---

*Stages 2–6 will be appended below as they are completed.*

---

## Stage 2 — Dashboard and Products pages redesign

**Completed:** 2026-12-06
**Commit:** `df4182b`
**Status:** ✅ Done

### Objective

Apply the new design token classes from Stage 1 to the Dashboard and Products pages (and their sub-components), making them visually match the Figma redesign. No API calls, business logic, payment handling, or backend code was changed.

### Files changed

| File | Summary of change |
|---|---|
| `packages/frontend/src/pages/DashboardPage.tsx` | `page-header`/`page-title`/`page-subtitle` heading; 4-column metric grid using `metric-card`/`metric-label`/`metric-value`/`metric-note`; 3-column quick actions; `card-flush` recent orders with `table` CSS class; `alert-error` for error state; `h1` instead of `h2` |
| `packages/frontend/src/components/analytics/SalesAnalyticsPanel.tsx` | Summary cards use `metric-card`; chart container uses `card`; product performance tables use `card-flush` + `table`; daily breakdown uses `table`; `alert-error` for error state; tighter preset button gap |
| `packages/frontend/src/components/inventory/InventoryAlertsSection.tsx` | Alert chips use `metric-card` with per-severity colour variants; `table-wrapper`/`table` for the alerts table; `alert-error` for error state; section header with "Review products" button link |
| `packages/frontend/src/components/inventory/RestockRecommendationsSection.tsx` | `table-wrapper`/`table` for recommendations table; `alert-error` for error state; `EmptyState` for empty; reliability warning preserved |
| `packages/frontend/src/pages/ProductsPage.tsx` | `page-header` with `h1`; 3-column summary chips (total / low stock / out of stock) using `metric-card`; search bar with SVG icon prefix; `select` CSS class on dropdowns; `table-wrapper`/`table` for product table; `alert-error` in create/edit/delete modals; low-stock and out-of-stock inline badges |

### Design decisions

- **Summary chips on Products page:** Total shown, Low stock, and Out of stock counts are derived from the currently loaded page of products (not a separate API call), consistent with the existing product list data.
- **`card-flush` for tables:** Tables that manage their own overflow/padding use `card-flush` (rounded border, no padding) rather than `card` (with `p-6`), so table rows reach the edges cleanly.
- **`table` CSS class:** The `table` class defined in Stage 1's `global.css` applies consistent `th`/`td` padding, header background, and row hover — no inline Tailwind needed on each cell.
- **`metric-card` for alert chips:** Reuses the same metric card primitive used on the dashboard, keeping visual weight consistent.
- **No new API calls:** The Products page summary counts are computed from the already-loaded `products` array — no extra request was added.

### Verification

```
Command: pnpm --filter @quedger/frontend test --run
Result:  3 test files, 45/45 tests passed — no regressions

Command: pnpm --filter @quedger/frontend build
Result:  tsc --noEmit clean, 99 modules, build in ~4.7 s

Command: git diff --stat HEAD -- packages/backend packages/shared
Result:  (empty — zero backend/shared changes)

Diff scope: 5 frontend files only —
  DashboardPage.tsx, ProductsPage.tsx, SalesAnalyticsPanel.tsx,
  InventoryAlertsSection.tsx, RestockRecommendationsSection.tsx
```

### Known limitations / follow-up

- The Products page summary chips count only the current page of results, not the full catalogue total. A full-catalogue count would require an additional API call or a separate summary endpoint — not currently available. The `meta.total` value is used for the "Total shown" chip to reflect the filtered total.
- The daily trend chart remains a pure CSS bar chart (no SVG/canvas library). It is accurate and accessible via `title` tooltips. A richer chart can be introduced in Stage 6 polish if the Figma warrants it.

---

## Stage 3 — Orders and Transactions pages redesign

**Completed:** 2026-12-06
**Commit:** `6936754`
**Status:** ✅ Done

### Objective

Apply the Stage 1 design token classes to the Orders and Transactions pages. No API calls, business logic, payment handling, or backend code was changed. Order status and payment status remain strictly separate.

### Files changed

| File | Summary of change |
|---|---|
| `packages/frontend/src/pages/OrdersPage.tsx` | `page-header`/`page-title`/`page-subtitle`; icon-prefixed search bar; `alert-error` for error state; `table-wrapper`/`table` CSS classes; `EmptyState` component |
| `packages/frontend/src/pages/TransactionsPage.tsx` | Same shell changes as Orders; added `alert-info` payment-status note explaining that payment status is set only by verified Paystack webhook events, never by browser redirects or QR scans |

### Design decisions

- **Payment-status note on Transactions:** The Figma spec says payment status must be clearly attributed to verified server-side events. The `alert-info` notice makes this visible in the UI without adding any new API surface.
- **No status filter added:** The existing `api.orders.list` and `api.transactions.list` endpoints accept `search` but not a status filter parameter. No filter was invented; the search input works as before.
- **Table layout:** Both pages now use the shared `table-wrapper`/`table` CSS classes, consistent with the Dashboard and Products pages.

### Verification

```
Command: pnpm --filter @quedger/frontend test --run
Result:  3 test files, 45/45 tests passed — no regressions

Command: pnpm --filter @quedger/frontend build
Result:  tsc --noEmit clean, 99 modules, build in ~3.6 s

Command: git diff --stat HEAD -- packages/backend packages/shared
Result:  (empty — zero backend/shared changes)

Diff scope: 2 frontend files only — OrdersPage.tsx, TransactionsPage.tsx
```
