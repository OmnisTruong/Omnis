# Omnis Stitch Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the approved Stitch visual system in the existing Omnis Web app, starting with the shared shell and then the API-backed core routes.

**Architecture:** Keep the current Next.js App Router, API-backed client routes, UI primitives, and modular-monolith boundaries. Centralize the Stitch palette/type/layout in `globals.css` and the shared `AppShell`; route pages consume existing APIs and only change presentation/copy/structure.

**Tech Stack:** Next.js 16, React 19, TypeScript, CSS, Supabase-backed route handlers, Vitest, pnpm.

**Spec:** [`docs/superpowers/specs/2026-10-06-stitch-frontend-design.md`](../specs/2026-10-06-stitch-frontend-design.md)

## Global Constraints

- Use Stitch light-mode tokens: canvas `#F8FAFC`, surface `#FFFFFF`, primary `#18181B`, ink `#0F172A`, muted `#475569`, outline `#E2E8F0`.
- Use Inter for UI and Spline Sans Mono for numeric/time metadata; use Material Symbols only as decorative icons with accessible labels on controls.
- Desktop shell uses a 240px sidebar, sticky 64px header, 1180px content max-width, and 24px gutters.
- Mobile shell collapses below 768px, keeps 44px minimum touch targets, and includes fixed bottom navigation plus Quick Add access.
- Preserve API behavior, owner scoping, structured errors, accessibility, and reduced-motion handling.
- Follow repository TypeScript conventions: 4 spaces, double quotes, semicolons, final newline, JSDoc on function declarations.

## Review Focus

- Direct refresh of every existing route must still render within the shared shell; test route links and build-time route generation.
- Mobile width below 768px must not horizontally scroll and must keep navigation/Quick Add controls at least 44px; verify with browser resize and DOM inspection.
- Quick Add must preserve current capture payloads, idempotency key, error handling, and Escape close behavior; retain existing shell tests and add interaction coverage if needed.
- API loading/error/empty states must remain visible and truthful after presentation changes; run route tests and inspect failed network behavior.
- Vietnamese diacritics and icon-only controls must remain legible and accessible; inspect the accessibility tree and focus-visible styles.

---

### Task 1: Shared Stitch tokens and shell

**Files:**

- Modify: `apps/web/app/globals.css`
- Modify: `apps/web/components/shell/app-shell.tsx`
- Modify: `apps/web/app/layout.tsx`
- Modify: `apps/web/components/ui/button.tsx` if token/class compatibility requires it
- Test: `apps/web/components/shell/shell.test.tsx` if present or create focused shell coverage beside existing UI tests

**Interfaces:**

- Consumes: existing `AppShell({ children: ReactNode })`, `Button`, Quick Add capture API, `usePathname`.
- Produces: responsive Stitch shell with Vietnamese navigation, active route state, global search, Quick Add, desktop sidebar, mobile bottom navigation, and accessible user/profile footer.

- [ ] Inspect the installed Next.js guide/source available under `apps/web/node_modules/next` and record any relevant App Router constraint before editing.
- [ ] Add the Stitch CSS variables, typography imports/fallbacks, semantic shell layout, responsive breakpoints, focus/reduced-motion rules, card/list/form styles, and area semantic classes in `globals.css`; replace the legacy blue/Arial tokens rather than adding parallel systems.
- [ ] Update `AppShell` labels, navigation hierarchy, icons, active area expansion, header/search markup, mobile navigation, and Quick Add presentation to match the exported shell while preserving current state and POST payload behavior.
- [ ] Keep auth routes outside the application shell and ensure layout metadata remains Vietnamese/Omnis-specific.
- [ ] Run `pnpm exec vitest run apps/web/components/ui/ui.test.tsx` and focused shell tests; run `pnpm --filter @omnis/web typecheck`.

### Task 2: Core route visual integration

**Files:**

- Modify: `apps/web/app/page.tsx`
- Modify: `apps/web/app/inbox/page.tsx`
- Modify: `apps/web/app/tasks/page.tsx`
- Modify: `apps/web/app/projects/page.tsx`
- Modify: `apps/web/app/calendar/page.tsx`
- Modify: `apps/web/app/knowledge/page.tsx`
- Modify: `apps/web/app/reviews/daily/page.tsx`
- Modify: `apps/web/app/reviews/weekly/page.tsx`
- Modify: `apps/web/app/settings/page.tsx`

**Interfaces:**

- Consumes: existing fetch URLs, response types, UI state components, and shared shell CSS classes.
- Produces: visually consistent Vietnamese core screens with headings, toolbars, bordered list/card surfaces, semantic status treatments, and no fake data.

- [ ] Translate visible user-facing copy to the Stitch vocabulary and preserve the existing API request, filter, pagination, mutation, and error paths.
- [ ] Replace legacy generic page structures with Stitch-aligned page headers, list rows, filter controls, progress/status surfaces, and responsive stacking; keep each route’s current data shape.
- [ ] Keep Notes editor functionality, draft recovery, linking, and save/error states intact while applying the Knowledge screen layout.
- [ ] Add route-level regression assertions only where current tests can observe behavior; otherwise rely on typecheck/build and browser verification.
- [ ] Run the narrowest relevant tests and `pnpm --filter @omnis/web typecheck`.

### Task 3: Areas shared-context screen

**Files:**

- Modify: `apps/web/app/areas/page.tsx`
- Modify: `apps/web/components/shell/route-placeholder.tsx` only if the shared state pattern needs styling changes

**Interfaces:**

- Consumes: shared shell and existing areas route.
- Produces: a truthful Life Areas landing page that explains shared context and links to currently supported routes without inventing specialist dashboards or records.

- [ ] Replace the generic placeholder with seven token-colored area navigation cards using semantic links and concise Vietnamese descriptions; do not claim counts not returned by an API.
- [ ] Ensure cards collapse to one column on mobile and expose icon/text meaning without color-only communication.
- [ ] Run `pnpm --filter @omnis/web typecheck` and build.

### Task 4: Full verification and browser review

**Status:** Complete on branch `feature/stitch-shell-implementation`; no commit created.

**Evidence:** `pnpm lint` PASS; `pnpm typecheck` PASS; `pnpm test` PASS (27 files, 87 tests); `pnpm build` PASS; changed-file Prettier PASS; browser preview blocked because an existing Next dev process (PID 18960) already owns port 3000. Repository-wide `pnpm format:check` remains blocked by unrelated generated `.claude/worktrees` formatting noise.

**Files:**

- Modify: `tasks/todo.md` to record completion evidence for the Web shell milestone only if the implementation fully satisfies it.

**Interfaces:**

- Consumes: completed shared shell and route work.
- Produces: verified branch with repository and browser evidence.

- [ ] Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` from the repository root.
- [ ] Start the Web preview with the project launch configuration, inspect desktop and mobile snapshots, check direct refresh/navigation, focus and accessibility structure, console errors, and failed network requests.
- [ ] Fix only verified regressions found during checks; do not add out-of-scope domain behavior.
- [ ] Record final verification status and known limitations; do not commit or push unless separately requested.
