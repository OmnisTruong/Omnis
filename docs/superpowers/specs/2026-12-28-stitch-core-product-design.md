# Omnis Core Product Stitch Design

> Date: 28/12/2026
> Sources:
> - `design/stitch-export/t_ng_quan_omnis/code.html`
> - `design/stitch-export/t_m_ki_m_omnis/code.html`
> - `design/stitch-export/c_i_t_omnis/code.html`
> - `design/stitch-export/pop_up_chi_ti_t_vi_c/code.html`
> - `design/stitch-export/pop_up_x_l_m_c_inbox/code.html`
> - Existing API routes under `apps/web/app/api/v1/` and `apps/web/app/api/me/route.ts`
> - User-selected Core product direction, 28/12/2026
> > Status: draft — awaiting approval

## Intent

Continue the Stitch implementation by completing the core personal-use loop with real API-backed screens and interactions, without adding specialist Life Area dashboards or fixture data.

## Goals

- Make Today visually match the Stitch control-room composition: greeting/header, dominant Next Up card, agenda, overdue, important-unscheduled, Inbox/project/habit summary links, and truthful loading/error/empty states.
- Replace the Search placeholder with a real query screen that requests existing owner-scoped records and renders type filters without fake results.
- Replace the Settings placeholder with the Stitch account/timezone/review/export layout, loading and saving only fields allowed by `/api/me`.
- Add reusable task editing and Inbox processing overlays that follow the Stitch pop-up layouts and call existing `PATCH`/`DELETE` APIs.
- Keep desktop, tablet, and mobile layouts accessible, keyboard operable, and free of horizontal overflow.

## Non-goals

- No new domain APIs, database tables, specialist Life Area dashboards, goals/habits subsystem, or fake counts.
- No changes to authentication, ownership rules, reminder delivery, or database schema.
- No broad redesign of already-integrated route pages.

## Approach

Build the smallest complete slice on top of existing routes. Today consumes `/api/v1/today`; Search uses existing list endpoints with query parameters and shows a truthful unavailable state if a unified search endpoint does not exist; Settings consumes `GET/PATCH /api/me`; task and Inbox overlays are shared client components mounted by the relevant existing pages and call `/api/v1/tasks/[id]` or `/api/v1/inbox/[id]`.

The overlays preserve the Stitch distinction between `scheduled_at` (when to work) and `due_at` (deadline), require a Life Area when promoting Inbox content, and keep structured error messages generic.

## Screens and behavior

### Today

- Header uses Vietnamese greeting and current date/timezone from the API response.
- `nextUp`, agenda, overdue, and important-unscheduled sections render only returned records.
- Summary cards link to Inbox and Projects; the habits/goals card is omitted unless a real API provides it.
- Every data section has an empty state; request failure has retry.

### Search

- Query is read from `q` and editable in the page.
- Results are grouped by existing record type; filter chips are derived from returned results, not hard-coded counts.
- Empty query and no results have explicit guidance.
- Failed or unavailable API requests show an error state rather than sample content.

### Settings

- Load profile via `GET /api/me`.
- Edit display name, timezone, and daily review enabled; save through `PATCH /api/me`.
- Export button remains a clearly labeled unavailable state until an export API exists; it must not imply a download occurred.
- Show success/error feedback with `aria-live`.

### Task detail overlay

- Open from task rows using a real task ID.
- Edit title, description, status, priority, Life Area, scheduled time, and deadline where the existing schema supports them.
- Save via `PATCH /api/v1/tasks/[id]`; delete via `DELETE`; close with Escape and visible close/cancel controls.

### Inbox processing overlay

- Open from an Inbox item.
- Edit title and select a required Life Area; optionally set project/schedule/deadline only if the current schema and loaded data support them.
- Promote through `PATCH /api/v1/inbox/[id]` with `status: "todo"`; delete through the existing DELETE route.
- Keep the item in Inbox until the API confirms the mutation.

## Accessibility and responsive rules

Use semantic dialog labeling, focus-visible styles, Escape close, live status messages, associated labels, and 44px minimum touch targets. Desktop overlays may use a right drawer or centered dialog; mobile uses a bottom sheet/full-width dialog with the same fields and actions. Respect reduced motion.

## Verification

Run focused route/component tests first, then `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. Use the real browser preview to inspect Today, Search, Settings, desktop/mobile overlays, direct refresh, accessibility tree, console errors, and failed network requests.

## Open decisions

None blocking. If a unified search API is absent, use the existing list endpoints with a narrow client-side query over owner-scoped response data and document the limitation; do not add a new API in this slice.
