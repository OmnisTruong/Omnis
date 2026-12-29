# Recurring Tasks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add owner-safe, timezone-aware recurring Tasks whose materialized occurrences behave as independent normal Tasks.

**Architecture:** Store a recurring series and an occurrence ledger separately from `tasks`. Generate a bounded local-date range into ordinary Task rows using an idempotent occurrence key; keep edit-one and cancel-one state on the occurrence ledger so existing Task, Calendar, Today, Inbox and Review reads continue to work without duplicate recurrence logic.

**Tech Stack:** Next.js App Router, TypeScript, Zod contracts, Supabase PostgreSQL/RLS, Vitest, existing Task and Calendar repositories.

**Spec:** `docs/superpowers/specs/2026-12-30-recurring-tasks-design.md`; source requirements: `tasks/prompts.md#t25`.

## Global Constraints

- Only implement after core Task/Calendar stability; preserve existing Task and Calendar contracts.
- Rules are daily, selected weekdays, weekly and monthly; no arbitrary RRULE parser.
- Occurrences are independent normal Tasks; no unexpected series rewrites.
- Evaluate recurrence in stored IANA timezone and store valid Task instants as UTC `timestamptz`.
- Spring-forward gaps are ledgered as `skipped`; fall-back overlaps create one deterministic occurrence.
- Duplicate generation must not create duplicate ledger rows or Tasks.
- Every recurrence row is owner-scoped and protected by server-side ownership validation plus RLS.
- Historical records use restrictive foreign keys; no destructive Production SQL, reset, or migration reapplication.
- No background queue, offline write sync, recurring Events, or new dependency unless explicitly approved.

## Review Focus

- Month-end rule with a day absent from the target month produces no occurrence, not a clamped date; test in Task 1.
- A range crossing a spring-forward gap records one skipped key and remains idempotent; test in Task 1.
- A fall-back repeated local hour creates one occurrence and one Task; test in Task 1.
- A repeated generation request after partial failure cannot create a second Task for one key; test in Task 3.
- An edit-one request cannot change the series or another occurrence, including cross-owner IDs; test in Task 4.

---

### Task 1: Recurrence contracts and pure local-time generator

**Files:**

- Create: `packages/api-contracts/src/recurring-task.ts`
- Modify: `packages/api-contracts/package.json`
- Create: `apps/web/lib/recurring-tasks/domain.ts`
- Test: `apps/web/lib/recurring-tasks/domain.test.ts`

**Interfaces:**

- Consumes: existing `dateOnlySchema`, `financeCurrencySchema` is not used; existing Task input types remain unchanged.
- Produces: `recurringTaskRuleSchema`, `recurringTaskCreateSchema`, `recurringTaskGenerateSchema`, `recurringTaskOccurrenceUpdateSchema`; `generateOccurrenceCandidates(series, from, to)`; `canonicalOccurrenceKey(localDate, localTime, timezone)`.

- [ ] **Step 1: Write failing domain tests** for daily, selected weekdays, weekly interval, monthly same-day, inclusive boundaries, absent monthly day, canonical keys, timezone conversion, spring-forward skipped status, fall-back deduplication and invalid timezone/time/range.

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm exec vitest run apps/web/lib/recurring-tasks/domain.test.ts`

Expected: FAIL because the recurrence domain module and contracts do not exist.

- [ ] **Step 3: Implement contracts and generator**

Implement exact signatures in the files above. Use the project’s installed date/time capability or a minimal deterministic helper already present in the repository; do not add a dependency. Keep local wall-clock identity separate from UTC storage. Return candidates with `{ occurrenceKey, localDate, localTime, status, scheduledAt }`, where DST gaps are `skipped` and overlap keys are emitted once.

- [ ] **Step 4: Run focused tests**

Run: `pnpm exec vitest run apps/web/lib/recurring-tasks/domain.test.ts`

Expected: all recurrence rule, boundary, timezone and DST tests pass.

- [ ] **Step 5: Commit**

```powershell
git add packages/api-contracts/src/recurring-task.ts packages/api-contracts/package.json apps/web/lib/recurring-tasks/domain.ts apps/web/lib/recurring-tasks/domain.test.ts
git commit -m "add recurring task recurrence domain" -m "Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

### Task 2: Recurrence schema, constraints and RLS

**Files:**

- Create: `supabase/migrations/202612300014_recurring_tasks.sql`
- Create: `apps/web/lib/recurring-tasks/schema.test.ts`

**Interfaces:**

- Consumes: Task table and owner FK from `supabase/migrations/202612230002_tasks.sql`; domain rule values from Task 1.
- Produces: `recurring_task_series` and `recurring_task_occurrences` tables consumed by the repository and APIs.

- [ ] **Step 1: Write the failing static migration test** asserting both tables, rule columns, IANA timezone storage, unique `(series_id, occurrence_key)`, owner-aware FKs, restrictive deletion, status/override columns, indexes and owner policies.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run apps/web/lib/recurring-tasks/schema.test.ts`

Expected: FAIL because migration `202612300014_recurring_tasks.sql` does not exist.

- [ ] **Step 3: Implement the migration**

Create series columns for owner, title/template fields, rule kind, interval, weekdays, start/end dates, local time, timezone, active state and timestamps. Create occurrence columns for owner, series, generated Task, canonical key, local identity, scheduled instant, status, override JSON and cancellation timestamps. Add restrictive owner/series/task FKs, unique key, range indexes, RLS and authenticated grants. Do not add a trigger that rewrites Tasks or deletes history.

- [ ] **Step 4: Run the schema test**

Run: `pnpm exec vitest run apps/web/lib/recurring-tasks/schema.test.ts`

Expected: PASS for schema, ownership and uniqueness assertions.

- [ ] **Step 5: Commit**

```powershell
git add supabase/migrations/202612300014_recurring_tasks.sql apps/web/lib/recurring-tasks/schema.test.ts
git commit -m "add recurring task schema and ownership policies" -m "Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

### Task 3: Series repository, idempotent generation and APIs

**Files:**

- Create: `apps/web/lib/recurring-tasks/repository.ts`
- Create: `apps/web/lib/recurring-tasks/repository.test.ts`
- Create: `apps/web/app/api/v1/recurring-tasks/route.ts`
- Create: `apps/web/app/api/v1/recurring-tasks/[id]/route.ts`
- Create: `apps/web/app/api/v1/recurring-tasks/[id]/generate/route.ts`
- Create: `apps/web/app/api/v1/recurring-tasks/[id]/cancel/route.ts`

**Interfaces:**

- Consumes: Task 1 contracts/domain generator and Task 2 tables; existing `insertTask`, `updateTask`, `deleteTask` ownership patterns.
- Produces: `createRecurringTaskSeries(ownerId, input)`, `listRecurringTaskSeries(ownerId)`, `updateRecurringTaskSeries(ownerId, id, input)`, `generateRecurringTaskOccurrences(ownerId, id, range)`, `cancelRecurringTaskSeries(ownerId, id)`.

- [ ] **Step 1: Write failing repository tests** for owner filtering, boundary generation, partial retry idempotency, inactive series rejection, and generated Task linkage.

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm exec vitest run apps/web/lib/recurring-tasks/repository.test.ts`

Expected: FAIL because repository functions and routes do not exist.

- [ ] **Step 3: Implement repository and route handlers**

Use authenticated owner IDs from Supabase server sessions. Keep generation bounded by validated dates. Insert occurrence ledger rows using the unique key and only create a Task for a newly inserted `pending` candidate; update ledger status to `generated` after Task creation and preserve already generated/skipped/cancelled rows on retry. Map ownership/not-found/conflict/validation failures to structured generic API errors.

- [ ] **Step 4: Run repository tests and typecheck**

Run: `pnpm exec vitest run apps/web/lib/recurring-tasks/repository.test.ts && pnpm typecheck`

Expected: focused repository tests and all workspace typechecks pass.

- [ ] **Step 5: Commit**

```powershell
git add apps/web/lib/recurring-tasks/repository.ts apps/web/lib/recurring-tasks/repository.test.ts apps/web/app/api/v1/recurring-tasks
git commit -m "add recurring task generation APIs" -m "Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

### Task 4: Independent occurrence edit, completion and cancellation

**Files:**

- Create: `apps/web/app/api/v1/recurring-task-occurrences/[id]/route.ts`
- Create: `apps/web/app/api/v1/recurring-task-occurrences/[id]/cancel/route.ts`
- Modify: `apps/web/lib/recurring-tasks/repository.ts`
- Test: `apps/web/lib/recurring-tasks/repository.test.ts`

**Interfaces:**

- Consumes: occurrence IDs and generated Task IDs from Task 3.
- Produces: `updateRecurringTaskOccurrence(ownerId, occurrenceId, input)` and `cancelRecurringTaskOccurrence(ownerId, occurrenceId)`; occurrence APIs that mutate only the targeted owner-owned occurrence and Task.

- [ ] **Step 1: Add failing tests** asserting completion of one occurrence leaves sibling status unchanged, edit-one changes only the targeted Task and records an override, cancel-one prevents regeneration but leaves series active, and cross-owner occurrence mutation returns not found/forbidden without changing data.

- [ ] **Step 2: Run tests to verify failure**

Run: `pnpm exec vitest run apps/web/lib/recurring-tasks/repository.test.ts`

Expected: FAIL on missing occurrence mutation behavior.

- [ ] **Step 3: Implement occurrence mutations**

Load the occurrence with owner and active-series predicates. Delegate Task status/title/schedule mutation through the existing owner-scoped Task behavior, then persist the occurrence override/cancel state. Never update the series or sibling occurrences. A cancelled occurrence’s unique key remains reserved.

- [ ] **Step 4: Run focused tests and typecheck**

Run: `pnpm exec vitest run apps/web/lib/recurring-tasks/repository.test.ts && pnpm typecheck`

Expected: all occurrence semantics and workspace typechecks pass.

- [ ] **Step 5: Commit**

```powershell
git add apps/web/lib/recurring-tasks/repository.ts apps/web/lib/recurring-task-occurrences apps/web/lib/recurring-tasks/repository.test.ts
git commit -m "support independent recurring task occurrences" -m "Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

### Task 5: Web Task/Calendar surface

**Files:**

- Create: `apps/web/app/recurring-tasks/page.tsx`
- Create: `apps/web/app/recurring-tasks/recurring-tasks.test.tsx`
- Modify: `apps/web/components/shell/app-shell.tsx`
- Modify: `apps/web/app/tasks/page.tsx`
- Modify: `apps/web/app/calendar/page.tsx`

**Interfaces:**

- Consumes: Task 3 series/generate APIs and Task 4 occurrence mutation APIs.
- Produces: accessible series form, bounded “generate occurrences” action, series list, occurrence edit/cancel actions, and links from Task/Calendar without duplicating Task business rules.

- [ ] **Step 1: Write failing UI tests** for labeled recurrence fields, timezone display, rule selection, generated occurrence list, one-occurrence edit/cancel affordances and accessible error/loading/empty states.

- [ ] **Step 2: Run tests to verify failure**

Run: `pnpm exec vitest run apps/web/app/recurring-tasks/recurring-tasks.test.tsx`

Expected: FAIL because the route and UI do not exist.

- [ ] **Step 3: Implement the minimum UI**

Use existing Button/TextField/LoadingState/EmptyState/ErrorState primitives. Keep series management separate from normal Task editing, clearly label “this occurrence” versus “this series”, and show the stored timezone and generation range. Calendar and Task pages should only add navigation/context links; their existing records remain the source of truth.

- [ ] **Step 4: Run UI tests and lint**

Run: `pnpm exec vitest run apps/web/app/recurring-tasks/recurring-tasks.test.tsx && pnpm lint`

Expected: UI tests and lint pass.

- [ ] **Step 5: Commit**

```powershell
git add apps/web/app/recurring-tasks apps/web/components/shell/app-shell.tsx apps/web/app/tasks/page.tsx apps/web/app/calendar/page.tsx
git commit -m "add recurring tasks web surface" -m "Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

### Task 6: Full verification and roadmap evidence

**Files:**

- Modify: `tasks/todo.md`
- Modify: `docs/superpowers/specs/2026-12-30-recurring-tasks-design.md`

**Interfaces:**

- Consumes: all previous tasks and existing Task/Calendar suites.
- Produces: recorded T25 verification evidence and explicit known limitations.

- [ ] **Step 1: Run focused recurrence tests**

Run: `pnpm exec vitest run apps/web/lib/recurring-tasks apps/web/app/recurring-tasks`

Expected: all recurrence domain, schema, repository and UI tests pass.

- [ ] **Step 2: Run repository checks**

Run: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

Expected: all checks pass, or pre-existing unrelated format warnings are documented without formatting unrelated files.

- [ ] **Step 3: Verify browser behavior**

Use the running Web preview to open `/recurring-tasks`, inspect the accessibility tree, test the create/generate/edit-one/cancel-one flow with a disposable authenticated account, and check responsive layout, console and failed requests. Do not use Production destructive operations.

- [ ] **Step 4: Update evidence**

Record exact commands/results, browser coverage and any skipped Supabase integration/device checks in `tasks/todo.md` and change the design status to implemented/verified with known limitations.

- [ ] **Step 5: Commit**

```powershell
git add tasks/todo.md docs/superpowers/specs/2026-12-30-recurring-tasks-design.md
git commit -m "document recurring tasks verification" -m "Co-Authored-By: Claude Code <noreply@anthropic.com>"
```
