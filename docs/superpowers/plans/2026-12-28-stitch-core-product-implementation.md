# Omnis Core Product Stitch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete the Stitch-aligned core product loop with API-backed Today, Search, Settings, and task/Inbox overlays.

**Architecture:** Keep the existing Next.js App Router and server APIs. Add only small shared client UI components for overlays; route pages continue to call owner-scoped APIs and preserve structured loading, error, and empty states.

**Tech Stack:** Next.js 16, React 19, TypeScript, CSS, Supabase-backed APIs, Vitest, pnpm.

**Spec:** [`docs/superpowers/specs/2026-12-28-stitch-core-product-design.md`](../specs/2026-12-28-stitch-core-product-design.md)

## Global Constraints

- Preserve `scheduled_at` separately from `due_at`.
- Inbox remains Tasks filtered by `status = inbox`.
- Do not add specialist Life Area dashboards, fake records, new dependencies, schema changes, or new business APIs.
- Maintain owner-scoped API behavior and generic public errors.
- Use 4-space TypeScript, double quotes, semicolons, JSDoc on declarations, visible focus, 44px mobile hit targets, and reduced-motion support.

## Review Focus

- Search must never show fixture content when a request is empty, fails, or returns no results.
- Overlay mutations must update the list only after the API confirms success and must preserve separate schedule/deadline fields.
- Escape, cancel, close, and focus-visible behavior must work for both task and Inbox overlays.
- Settings must not claim export success when no export API exists.
- Mobile overlays and dense Today sections must not horizontally overflow.

---

### Task 1: Today control-room screen

**Files:**

- Modify: `apps/web/app/page.tsx`
- Modify: `apps/web/app/globals.css` only for missing Today layout classes
- Test: `apps/web/app/today.test.ts`

**Interfaces:**

- Consumes: `GET /api/v1/today` and `TodayResponse`.
- Produces: Stitch-aligned Today sections with truthful API-driven content and links to `/inbox` and `/projects`.

- [ ] Add regression assertions for `Next Up`, agenda, overdue, important unscheduled, and truthful summary links; assert the habits/goals card is not invented.
- [ ] Refine the page markup to match Stitch hierarchy while retaining `LoadingState`, `ErrorState`, `EmptyState`, timezone formatting, and returned data only.
- [ ] Add only necessary CSS for dominant card, agenda rows, overdue treatment, and summary cards across desktop/mobile.
- [ ] Run `pnpm exec vitest run apps/web/app/today.test.ts` and `pnpm --filter @omnis/web typecheck`.
- [ ] Commit with `Implement Stitch Today control room`.

### Task 2: Real Search screen

**Files:**

- Modify: `apps/web/app/search/page.tsx`
- Modify: `apps/web/app/globals.css` only for search-specific layout if needed
- Test: `apps/web/app/search/search.test.ts`

**Interfaces:**

- Consumes: Existing list APIs `/api/v1/tasks`, `/api/v1/projects`, `/api/v1/notes`, and `/api/v1/inbox`; query from `q`.
- Produces: Search results grouped by record type, derived filter counts, and explicit empty/error states.

- [ ] Add tests for empty query, result type derivation, no results, and failed request copy without fixture titles.
- [ ] Implement a client page that reads `q`, fetches existing owner-scoped list endpoints, normalizes only returned records, and filters locally by the query when an endpoint lacks a unified search contract.
- [ ] Render Stitch search header, input, type chips, result rows, area labels when present, and responsive empty/error states.
- [ ] Run the focused search test and typecheck.
- [ ] Commit with `Implement API-backed Stitch search`.

### Task 3: Settings profile screen

**Files:**

- Modify: `apps/web/app/settings/page.tsx`
- Modify: `apps/web/app/globals.css` only for settings-specific layout if needed
- Test: `apps/web/app/settings/settings.test.ts`

**Interfaces:**

- Consumes: `GET/PATCH /api/me` and the existing profile schema fields.
- Produces: Stitch account/timezone/review settings with save feedback and honest export state.

- [ ] Add tests for profile loading, PATCH payload allowlist, save success, save failure, and export-unavailable copy.
- [ ] Implement controlled form state for display name, timezone, and daily review enabled with loading/error/success states.
- [ ] Render account/timezone, review reminder, and export sections in the Stitch layout; leave export disabled or clearly unavailable because no export API exists.
- [ ] Run focused settings tests and typecheck.
- [ ] Commit with `Implement Stitch profile settings`.

### Task 4: Shared task detail overlay

**Files:**

- Create: `apps/web/components/tasks/task-detail-dialog.tsx`
- Modify: `apps/web/app/tasks/page.tsx`
- Modify: `apps/web/app/page.tsx` if Today task rows expose the dialog
- Modify: `apps/web/app/globals.css`
- Test: `apps/web/components/tasks/task-detail-dialog.test.tsx`

**Interfaces:**

- Consumes: task row data and `PATCH/DELETE /api/v1/tasks/[id]`.
- Produces: accessible task edit/delete dialog with title, description, status, priority, Life Area, scheduled time, and due time fields supported by current schema.

- [ ] Add component tests for open/close, Escape, submit payload, delete action, error state, and separate scheduled/due fields.
- [ ] Implement a controlled semantic dialog with focusable close/cancel actions, `aria-labelledby`, live feedback, and minimum touch targets.
- [ ] Mount it from task rows and refresh/update the source list only after successful mutation.
- [ ] Run focused component tests and typecheck.
- [ ] Commit with `Add Stitch task detail dialog`.

### Task 5: Shared Inbox processing overlay

**Files:**

- Create: `apps/web/components/inbox/inbox-process-dialog.tsx`
- Modify: `apps/web/app/inbox/page.tsx`
- Modify: `apps/web/app/globals.css`
- Test: `apps/web/components/inbox/inbox-process-dialog.test.tsx`

**Interfaces:**

- Consumes: Inbox task row data and `PATCH/DELETE /api/v1/inbox/[id]`.
- Produces: accessible Inbox processing dialog requiring a Life Area before promoting to `todo`, with delete and cancel paths.

- [ ] Add tests for required Life Area validation, promote payload, delete action, Escape close, and failed mutation retention.
- [ ] Implement Stitch-aligned dialog fields and actions; keep item visible until API success.
- [ ] Replace current inline process-only actions with an `Xử lý` entry point plus compact actions that remain accessible.
- [ ] Run focused component tests and typecheck.
- [ ] Commit with `Add Stitch Inbox processing dialog`.

### Task 6: Full verification and browser review

**Files:**

- Modify: `tasks/todo.md`

- [ ] Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`; record limitations without touching unrelated generated files.
- [ ] Start the Web preview using the existing launch configuration; inspect Today, Search, Settings, task dialog, and Inbox dialog at desktop and mobile widths.
- [ ] Check accessibility snapshots, focus/keyboard behavior, console errors, failed network requests, and direct refresh.
- [ ] Fix only verified regressions, rerun relevant checks, and record final evidence in `tasks/todo.md`.
- [ ] Commit with `Verify Stitch core product slice`.
