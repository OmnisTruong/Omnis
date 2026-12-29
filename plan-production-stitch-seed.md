# Plan: Stitch production seed data and remaining UI

## Context
The user wants realistic Google Stitch-shaped records inserted into the linked Supabase Production project for owner `6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c`. They explicitly instructed to skip local and send data directly to Supabase. They also require idempotency, batch identification, a safe cleanup SQL, preservation of APIs/auth/RLS/ownership, and review of exact table/count/SQL/owner/risk before production execution. No SQL has been run. Production write is gated on review of the concrete SQL and preflight results.

## Current state
- Existing migrations define owner-scoped `profiles`, `life_areas`, `tasks`, `projects`, `events`, `notes`, `reminders`, `notifications`, `note_task_links`, and `note_project_links`.
- RLS policies generally enforce `auth.uid() = owner_id`; composite owner-aware foreign keys constrain relationships.
- Existing seed only fills default Life Areas, idempotently by `(owner_id, key)`.
- UI routes already call owner-scoped APIs. Core pages include Today, Inbox, Tasks, Projects, Calendar, Knowledge, Areas, Search, Settings, daily and weekly review.
- Local Supabase is unavailable because Docker Desktop's engine was not running; per the latest instruction local verification will be skipped.
- Credentials previously surfaced in internal tool output must not be reused or printed; rotate before any production access.

## Design
1. Use additive schema changes for explicit seed identity, not title matching. Add a `seed_batch_id uuid` nullable column to tables receiving seed-owned rows, plus suitable uniqueness/index constraints scoped by owner and batch. For link tables, use an explicit batch marker or associate the link rows with deterministic seeded IDs and verify that cleanup predicate cannot include user-created links. Avoid modifying normal API behavior or response contracts.
2. Seed with one constant batch UUID and fixed record UUIDs. Insert parent rows before dependent rows. Fail fast if the target profile is absent, if a batch UUID already exists with a conflicting owner, or if required relations are inconsistent. Re-running the same seed is a no-op and does not rewrite any existing row.
3. Seed a compact cross-linked dataset based on Stitch examples: 7 default Life Areas (insert missing only), 4 Projects, 12 Tasks, 5 Events, 4 Notes, 4 note-task links, 3 note-project links, 3 Reminders, 2 Notifications. Total expected additions: 44 rows including Life Areas only when missing (0–7); the SQL must print exact preflight counts before production execution. Exclude delivery queues, push tokens, and request idempotency internals because those aren't UI demo content.
4. Add a cleanup script that lists exact batch-owned row counts first and deletes only rows with the exact batch marker, in FK-safe order (notifications before reminders, links before notes/tasks/projects, then events and areas only if explicitly batch-owned). Do not delete default Life Areas that existed before seeding. Cleanup is never run automatically.
5. Keep frontend data API-backed; refine only existing route presentation against Stitch. Do not embed demo records or add a mock-data mode. Preserve auth, ownership, semantic controls and existing mutation behavior.

## Files
- Modify `supabase/migrations/` with the seed-batch marker schema and RLS-consistent constraints.
- Create `supabase/seed/stitch-production-data.sql` with fixed IDs, target-owner preflight, safe idempotent inserts, and a final per-table count report.
- Create `supabase/seed/cleanup-stitch-production-data.sql` with a read-only preview query and exact-batch-only deletion statements; require a manual explicit execution and transaction review.
- Modify `supabase/tests/rls-and-seed.sql` to assert marker columns/indexes, owner isolation and repeat-run behavior.
- Update selected existing app pages/styles/tests only after identifying concrete visual gaps against the Stitch exports; all data continues to come from the existing APIs.

## Verification
- Validate SQL structure and schema constraints without connecting to production; do not run local Supabase in accordance with the user's latest direction.
- Before production: run a read-only inventory for the specified owner and batch, verify profile exists, verify exact insert counts and all referenced IDs, inspect SQL and cleanup order, and present the complete SQL/counts/risks for user review.
- After the user approves the reviewed SQL and preflight, execute only the additive seed (not cleanup), verify per-table counts/ownership/FK links, and confirm idempotent re-run does not change counts.
- Run relevant Vitest tests, then repository format/lint/typecheck/test/build; browser-check changed UI routes if previewable.

## Risks and gates
- The supplied owner UUID must exist in `public.profiles`; otherwise FK checks will fail. Do not create an auth user implicitly.
- RLS requires owner-authenticated execution or controlled server-side database execution. Never weaken RLS or expose service credentials.
- Migration and seed are distinct operations; migration must be applied before inserts. Verify production schema version before execution.
- Fixed IDs and batch markers must never collide with existing rows; abort on collisions.
- Cleanup relies only on exact batch markers and FK-safe order; never use owner-wide deletion predicates.
- No production statement is run until the user reviews the exact SQL, exact table counts, owner UUID and preflight report. Only seed inserts are authorized; no cleanup/deletion is authorized.
- Rotate any credential that appeared in internal tool output before accessing production. Do not read or reuse the secret from project environment files.
