# Omnis Stitch Frontend Design

> Date: 06/10/2026
> Sources:
>
> - `design/stitch-export/stitch_omnis_frontend_web_implementation/omnis_agent_handoff_architecture_spec.md`
> - `design/stitch-export/stitch_omnis_frontend_web_implementation/omnis_sage_control_room.md`
> - Exported Stitch screens and screenshots under `design/stitch-export/stitch_omnis_frontend_web_implementation/`
> - User-approved shell-first implementation approach, 06/10/2026
>   Base code: branch `feature/stitch-shell-implementation`
>   Status: approved for implementation

## Intent

Bring the existing Omnis Web experience in line with the provided Vietnamese Stitch design while preserving its current Next.js routes, accessible controls, and API-backed business behavior. The first delivery prioritizes the shared app shell and the existing core-loop routes; the shell and styling become coherent before expanding individual screen coverage.

## Goals

- Match Stitch light-mode visual direction: canvas `#F8FAFC`, white surfaces, thin `#E2E8F0` borders, charcoal primary controls, Inter, Material Symbols, spacing/radius scale, and seven Life Area semantic colors.
- Provide a responsive desktop sidebar/header and mobile top bar/bottom navigation with touch targets of at least 44px.
- Keep existing route handlers and API calls as the source of record; do not replace real data with fixtures.
- Bring current Today, Inbox, Tasks, Projects, Calendar, Knowledge, Areas, reviews, and Settings routes toward the exported visual structure in dependency order.
- Preserve accessible names, keyboard focus, reduced-motion support, loading/error/empty states, and direct route access.

## Non-goals

- No new specialist Life Area dashboards or domain modules.
- No new business APIs, database model changes, or client-side duplicated business rules.
- No fake records to fill visual gaps; screens with no backend capability use real empty states.
- No dark theme, gradients, glassmorphism, or broad architecture refactor.

## Constraints

- Preserve modular-monolith boundaries and owner-scoped server/API behavior.
- Before editing Next.js code, consult the installed Next.js 16 guide. The checkout currently has no discoverable `apps/web/node_modules/next/dist/docs/` files; confirm and use the installed package's available guide/source before implementation.
- TypeScript uses 4 spaces, double quotes, semicolons; keep existing component and route conventions.
- Stitch typography: Inter UI; Spline Sans Mono only for numeric/time metadata; Material Symbols Outlined icons.
- Desktop sidebar 240px; content max-width 1180px; desktop gutters 24px, mobile gutters 16px; mobile <768px single column with fixed bottom nav and Quick Add access.
- Use semantic controls, visible focus, reduced-motion handling, and 44px minimum mobile hit area.

## Approaches

1. Shell-first, route-by-route fidelity (chosen): update shared tokens/shell, then restyle existing API-backed routes; coherent early result, low duplication, staged screenshot refinement.
2. Static Stitch reproduction first: faster initial visual likeness but introduces fixture/model duplication and later integration rework.
3. Domain/API expansion first: prioritizes missing product behavior but delays visual delivery and expands scope beyond the current request.

The first approach was chosen because the repository already has core routes and APIs, and its architecture explicitly forbids duplicating business rules or adding empty specialist dashboards.

## Design direction

- Palette: canvas `#F8FAFC`, surface `#FFFFFF`, primary `#18181B`, ink `#0F172A`, muted `#475569`, outline `#E2E8F0`; retain area-specific tints/foregrounds from the spec.
- Type: Inter for all UI; Spline Sans Mono for tabular counts and times; decorative Material Symbols are hidden from assistive technology.
- Layout: fixed 240px left navigation and sticky 64px header on desktop; content centered at 1180px. Under 768px use a compact 56px header, single-column content, fixed bottom navigation and floating Quick Add.
- Surface rules: flat bordered cards, no card shadows; elevated shadow only for overlays/popovers/drawers/bottom sheets.
- Copy: use calm, practical Vietnamese sentence case for user-facing UI while retaining domain names consistently.

## Current state

- `apps/web/components/shell/app-shell.tsx` provides the current navigation, global search, Quick Add dialog, and sign-in/sign-up shell bypass; it uses English labels and a desktop-only sidebar/mobile nav.
- `apps/web/app/globals.css` uses Arial and an older blue palette, with shared shell and legacy route styles.
- Existing routes include API-backed Today, Inbox, Tasks, Projects, Calendar, and Knowledge; Areas and Search are placeholders, and Settings/Auth routes exist.
- `tasks/roadmap.md` says Life Areas are shared contexts, not specialist apps; `tasks/todo.md` tracks the existing Web shell milestone as unfinished.
- The Stitch export includes multiple screen HTML files, screenshots, and the architecture spec; no file literally named `DESIGN.md` was found.

## Implementation and verification

1. Establish shared Stitch tokens and responsive shell without changing Quick Add API behavior.
2. Apply visual patterns/copy to existing routes, preserving their current requests, filters, and state handling.
3. Implement Areas as a shared-context view only, without invented backend entities or fake counts.
4. Verify focused tests, formatting, lint, typecheck, suite/build; run the Web preview and check route navigation, direct refresh, responsive states, accessibility tree, console, and network errors.

## Open questions

None blocking. If an exported detail cannot map to an existing route or backend contract, preserve current behavior and use a truthful empty/unavailable state rather than inventing data.
