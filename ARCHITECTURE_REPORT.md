# Omnis Repository Architecture Intelligence

## Scope and evidence method

This report uses the existing `graphify-out/GRAPH_REPORT.md` and `graphify-out/graph.json` as the primary structural source, followed by targeted source inspection for authentication, APIs, repositories, contracts, and migrations. The graph reports 366 nodes, 668 edges, and 18 communities; extraction is reported as 100% EXTRACTED with 0% AMBIGUOUS and no detected import cycles. Claims marked **EXTRACTED** come directly from graph edges or source code. Claims marked **INFERRED** are architectural interpretations that follow from those facts.

## 1. Architecture overview

Omnis is a pnpm workspace with three principal layers:

- **Web application — `apps/web/` (EXTRACTED):** Next.js App Router pages, route handlers, middleware, UI components, and server-side libraries. `apps/web/package.json` depends on Next, React, Supabase SSR/JS, Zod, and the shared contracts package.
- **Mobile application — `apps/mobile/` (EXTRACTED):** Expo/React Native Android companion. `App.tsx` owns the shell navigation, Quick Add, and Calendar fetch. Its package currently depends on Expo, React Native, and `expo-status-bar`; it does not yet declare a notification provider dependency.
- **Shared contracts/config — `packages/` (EXTRACTED):** `@omnis/api-contracts` contains Zod schemas for tasks, projects, capture, events, reminders, pagination, errors, date-only values, and offset-aware instants. `pnpm-workspace.yaml` includes `apps/*` and `packages/*`.
- **Persistence — `supabase/` (EXTRACTED):** SQL migrations define profiles/Life Areas, tasks, idempotency keys, notes/events/reminders, projects, and calendar constraints. RLS policies are owner based.
- **Product architecture — `tasks/` (EXTRACTED):** roadmap, todo, plan, and prompts describe the intended modular-monolith boundaries and acceptance criteria.

The Web application follows a route → repository/service → Supabase pattern. UI pages import shared presentation primitives (`Button`, `EmptyState`, `ErrorState`, `LoadingState`) and call application APIs. API handlers parse contracts, authenticate through the server Supabase client, call domain/repository code, and return structured JSON errors. This separation is **EXTRACTED** in route imports and source implementations; the conclusion that it is the project’s primary application pattern is **INFERRED** from repeated files.

## 2. Module dependency map

```text
Web UI / Mobile shell
        │ HTTP fetch
        ▼
Next.js App Router route handlers
        │ Zod contract parsing + auth lookup
        ▼
Domain/repository libraries
        │ owner_id predicates + allowlisted writes
        ▼
Supabase SSR client
        │ cookies-backed auth session
        ▼
Supabase PostgreSQL + RLS + migrations

Shared Zod contracts ───────► Web routes and repositories
Profile settings ───────────► timezone/calendar/daily-review calculations
UI primitives ──────────────► pages and route placeholders
```

### Critical graph-backed dependencies

- `createSupabaseServerClient()` is the dominant graph hub with **41 edges** (**EXTRACTED**, `GRAPH_REPORT.md:30-40`). Auth routes, profile routes, capture, task, project, inbox, event/calendar, and reminder handlers all depend on it. The graph explicitly records calls from sign-in, sign-out, and `/api/me` (**EXTRACTED**, `GRAPH_REPORT.md:47-51`).
- `next` is a cross-community dependency with 17 edges and `vitest` has 17 edges (**EXTRACTED**, `GRAPH_REPORT.md:31-39`). These are ecosystem hubs rather than domain abstractions.
- `Button`, `RoutePlaceholder`, `EmptyState`, `ErrorState`, and `LoadingState` are highly reused UI nodes (**EXTRACTED**, `GRAPH_REPORT.md:34-39`). `RoutePlaceholder` is called by Home, Areas, Calendar, Knowledge, Search, and Settings pages (**EXTRACTED**, graph edges).
- The task community links API handlers to `listTasks`/`insertTask`, task contracts, and `apiErrorSchema` (**EXTRACTED**, `GRAPH_REPORT.md:67-70`).
- The capture community links `POST /api/v1/capture` to `captureRecord`, idempotency helpers, `insertTask`, and non-task insertion (**EXTRACTED**, graph query output).

### Circular dependencies and coupling

Graphify reports **no import cycles** (**EXTRACTED**, `GRAPH_REPORT.md:54-55`). The strongest coupling is hub coupling, not circular coupling: many route handlers directly import `createSupabaseServerClient`, and repositories directly construct their own Supabase client. This is **EXTRACTED** from source imports and graph edges. The risk interpretation—changes to authentication/session construction can affect most application endpoints—is **INFERRED**.

## 3. Critical data-flow analysis

### Authentication and authorization

1. Sign-in validates email/password with a strict Zod schema and calls `supabase.auth.signInWithPassword`; it returns only `{ authenticated: true }`, not tokens (**EXTRACTED**, `apps/web/app/api/auth/sign-in/route.ts:6-39`).
2. `createSupabaseServerClient()` creates a cookie-backed `@supabase/ssr` client using `next/headers` cookies (**EXTRACTED**, `apps/web/lib/supabase/server.ts:1-35`).
3. Route handlers call `supabase.auth.getUser()` and return a structured 401 when no authenticated user exists (**EXTRACTED**, `apps/web/app/api/v1/capture/route.ts:18-26`, task/event/reminder routes).
4. Repositories add `owner_id = authenticated user id` and active-record predicates to reads and writes (**EXTRACTED**, `apps/web/lib/tasks/repository.ts:19-27, 73-96, 106-120`; `apps/web/lib/events/repository.ts:17-30, 53-64`).
5. PostgreSQL RLS adds owner policies for tasks, events, reminders, notes, notifications, and deliveries (**EXTRACTED**, migration files). RLS is therefore defense in depth; server-side owner predicates are also present (**EXTRACTED**).

### API request/response flow

- Requests enter Next.js App Router route handlers under `apps/web/app/api/**` (**EXTRACTED**).
- Contract schemas parse body/query before mutation. Examples include `captureSchema`, `taskCreateSchema`, `eventCreateSchema`, and `reminderCreateSchema` (**EXTRACTED**).
- Successful mutations return `{ data }` and list endpoints add page/pageSize/totalItems/totalPages (**EXTRACTED**, task/event/reminder routes).
- Public failures use generic structured `{ error: { code, message, details? } }` responses and map ownership failures to 403, missing records to 404, validation to 422, and unauthenticated requests to 401 (**EXTRACTED**, route files).
- Web pages fetch APIs and render loading/error/empty states; Calendar uses `/api/v1/calendar/{view}` and separates appointments from overdue tasks (**EXTRACTED**, `apps/web/app/calendar/page.tsx:34-117`). Mobile Calendar fetches `/api/v1/calendar/agenda` and preserves distinct Event/Task labels (**EXTRACTED**, `apps/mobile/App.tsx:22-61`).

### Database access and transformations

- Repository functions use Supabase query builders with explicit owner predicates, filters, ranges, and allowlisted columns (**EXTRACTED**, task/event/reminder repositories).
- Task creation maps camelCase contract fields to snake_case database columns (`scheduledAt` → `scheduled_at`, etc.) (**EXTRACTED**, `apps/web/lib/tasks/repository.ts:73-96`). Event repository performs the same mapping and validates merged PATCH windows (**EXTRACTED**, `apps/web/lib/events/repository.ts:33-50, 66-100`).
- Calendar repository reads Events and Tasks in parallel, adds explicit `type: "event"` / `type: "task"`, then calls `buildCalendarTimeline` (**EXTRACTED**, `apps/web/lib/events/repository.ts:113-140`). Domain logic applies half-open overlap warnings and keeps overdue Tasks separate (**EXTRACTED**, `apps/web/lib/events/domain.ts` and tests).
- Capture uses an idempotency lookup/claim pattern, hashes the request, delegates task creation to `insertTask`, and inserts other record types through a common branch (**EXTRACTED**, `apps/web/lib/capture/service.ts:17-72`).

## 4. Architectural risks

### High priority

1. **Authentication client is a single high-connectivity change point.** `createSupabaseServerClient()` has 41 graph edges (**EXTRACTED**). It centralizes correct session behavior, but a regression in cookie handling, environment validation, or Supabase SSR setup can affect nearly every authenticated route (**INFERRED**).
2. **Delivery pipeline is incomplete relative to the product plan.** The repository has reminder CRUD/schema work and notification tables, but graph/source inspection found no provider adapter, internal dispatcher, atomic delivery-claim implementation, Expo notification dependency, or scheduler route (**EXTRACTED** from file inventory/search). This is the largest functional gap against T14 (**INFERRED**).
3. **Idempotency claim is not fully atomic in the existing capture flow.** `captureRecord` performs a read, then inserts an idempotency row (**EXTRACTED**, `apps/web/lib/capture/service.ts:19-60`). Concurrent requests can race to the insert; database uniqueness limits the outcome, but the service currently maps claim failure generically rather than replaying/handling the winner deterministically (**INFERRED**).
4. **Calendar range calculation has timezone risk.** The Calendar route calculates range boundaries from request dates; profile timezone is available in `/api/me`, but the route does not yet demonstrate profile-IANA boundary calculation (**EXTRACTED** from targeted inspection). The risk of day/week boundaries drifting around UTC and DST is **INFERRED** and requires timezone tests.
5. **Mobile and Web notification ownership is not yet integrated.** Mobile has no `expo-notifications` dependency (**EXTRACTED**, `apps/mobile/package.json`), and startup intentionally requests no notification permissions (**EXTRACTED**, `apps/mobile/App.test.ts`). This is safe by default but means push registration and denial/fallback behavior remain unimplemented (**INFERRED**).

### Medium priority

6. **Route handlers repeat authentication/error mapping.** Many handlers independently create the server client, call `getUser`, parse errors, and construct responses (**EXTRACTED**). This is a modularity opportunity, but centralizing too aggressively could obscure route-specific policy (**INFERRED**).
7. **Domain logic and repository logic are unevenly separated.** Tasks/events have pure domain modules and tests; capture and reminder behavior still contain orchestration in service/repository layers (**EXTRACTED**). The inconsistency can make state transitions and scheduler semantics harder to test (**INFERRED**).
8. **UI placeholder concentration signals incomplete feature surfaces.** Graphify identifies `RoutePlaceholder` as a hub and the source shows Home, Areas, Knowledge, Search, and Settings still use it (**EXTRACTED**). This is product incompleteness rather than a defect; replacing placeholders should follow the roadmap, not create duplicated specialist dashboards (**INFERRED**).
9. **Graph is a structural snapshot.** `GRAPH_REPORT.md` says it was generated in cluster-only mode and file stats are unavailable (**EXTRACTED**, lines 3-8). It also reports two thin communities omitted (**EXTRACTED**, lines 123-124). Any conclusion about runtime behavior, SQL execution, or unindexed files must be verified against source/tests (**INFERRED limitation).

## 5. Prioritized improvement roadmap

### P0 — Make delivery semantics durable

- Add a server-only provider interface with Expo and in-app adapters.
- Implement atomic claim/lease updates for `notification_deliveries` and enforce `(reminder_id, occurrence_key, channel)` uniqueness.
- Persist provider failures, retry count, next-attempt time, terminal failure, and fallback notification state.
- Add protected bounded job routes or platform cron integration; do not add a queue or microservice.
- Add concurrency, duplicate-send, timeout ambiguity, provider failure, and delivery audit tests.

### P1 — Harden owner/timezone correctness

- Use profile IANA timezone for Calendar day/week bounds and daily review occurrence generation.
- Test midnight, DST transitions, timezone changes, and immutable stored instants.
- Centralize target validation for Reminder → Task/Event and retain database composite owner FKs as defense in depth.
- Make create-idempotency claims atomic and map uniqueness races to deterministic replay/in-flight outcomes.

### P2 — Reduce cross-cutting coupling

- Introduce a small authenticated-request helper that returns the Supabase client plus user, while preserving route-specific error policy.
- Keep repositories owner-scoped and move state-transition/retry decisions into pure domain modules.
- Add contract exports and response schemas for notification/delivery DTOs so Web and Mobile consume one API shape.
- Add focused integration tests around repository ownership/RLS rather than relying only on pure predicates.

### P3 — Complete product surfaces in roadmap order

- Replace `RoutePlaceholder` pages only when the corresponding product task is ready.
- Keep shared UI primitives accessible and avoid specialist dashboards or duplicated domain systems.
- Add Mobile notification registration only after server delivery semantics and permission UX are defined.

## 6. Most important unresolved architectural question

**What is the authoritative delivery contract when a provider call times out after the provider may have accepted the message?**

The database ledger can prevent duplicate logical deliveries, but it cannot by itself know whether an ambiguous network timeout produced an external push. The repository needs an explicit policy: provider-level idempotency keyed by `deliveryId`/`occurrenceKey`, or a terminal ambiguous state requiring reconciliation. This decision controls whether retries can be safe, how push-denied fallback is triggered, and what the delivery audit promises. It should be resolved before enabling production push retries.

## Evidence index

- Graph summary, hubs, communities, cycles, and gaps: [`graphify-out/GRAPH_REPORT.md`](graphify-out/GRAPH_REPORT.md).
- Graph edge source: [`graphify-out/graph.json`](graphify-out/graph.json).
- Auth/session client: [`apps/web/lib/supabase/server.ts`](apps/web/lib/supabase/server.ts), [`apps/web/app/api/auth/sign-in/route.ts`](apps/web/app/api/auth/sign-in/route.ts).
- Capture flow: [`apps/web/app/api/v1/capture/route.ts`](apps/web/app/api/v1/capture/route.ts), [`apps/web/lib/capture/service.ts`](apps/web/lib/capture/service.ts).
- Task repository/contracts: [`apps/web/lib/tasks/repository.ts`](apps/web/lib/tasks/repository.ts), [`packages/api-contracts/src/task.ts`](packages/api-contracts/src/task.ts).
- Event/calendar flow: [`apps/web/lib/events/repository.ts`](apps/web/lib/events/repository.ts), [`apps/web/lib/events/domain.ts`](apps/web/lib/events/domain.ts), [`apps/web/app/calendar/page.tsx`](apps/web/app/calendar/page.tsx).
- Profile/timezone settings: [`apps/web/app/api/me/route.ts`](apps/web/app/api/me/route.ts), [`apps/web/lib/profile-schema.ts`](apps/web/lib/profile-schema.ts).
- Persistence/RLS: [`supabase/migrations/202612230001_profiles_and_life_areas.sql`](supabase/migrations/202612230001_profiles_and_life_areas.sql), [`supabase/migrations/202612230002_tasks.sql`](supabase/migrations/202612230002_tasks.sql), [`supabase/migrations/202612230004_capture_records.sql`](supabase/migrations/202612230004_capture_records.sql).
