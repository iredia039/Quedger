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
