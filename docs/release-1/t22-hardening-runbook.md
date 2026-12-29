# T22 Hardening and Release 1 Runbook

> Status: operational procedure; Release 1 remains blocked until every evidence item is attached.

## Safety constraints

- Never run reset, destructive SQL, migration reapplication, or account deletion against Production.
- Supabase Auth is the only identity system. Use two disposable authenticated accounts for isolation tests.
- Keep backup artifacts outside the repository. Never record credentials, tokens, cookies, or private record contents.
- A failed verification is evidence of a blocked gate, not a reason to weaken a policy or test.

## Verification order

1. Run the repository checks from the root:

   ```powershell
   pnpm test
   pnpm lint
   pnpm typecheck
   pnpm build
   pnpm format:check
   ```

2. Run the read-only policy audit in `supabase/diagnostics/production-schema-reconciliation.sql` using a read-only database session. Confirm every personal table has RLS enabled, an owner policy using `auth.uid()`, and owner-scoped foreign keys where applicable.
3. Run the authenticated cross-owner test with disposable accounts A and B. Read-only assertions must prove A cannot list or fetch B's records; write assertions must use temporary records and remove only those temporary records after the test. Do not test account deletion.
4. Run Web browser checks on `/sign-in` and authenticated core routes: direct refresh, mobile viewport, accessibility tree, console errors, failed requests and loading/error states.
5. Run Android checks: `pnpm exec expo config --json`, `pnpm exec expo export --platform android`, then execute the four-tab flow with TalkBack on a disposable device/emulator. Denied notification permission must leave the in-app reminder fallback usable.

## Backup and restore test (disposable target only)

1. Create or select a disposable Supabase project/database and record its project reference outside Git.
2. Apply the current migration set once to that target. Do not use Production.
3. Create two synthetic Auth users and one owner-scoped fixture per user.
4. Produce a database backup with the approved Supabase backup mechanism. Store the artifact outside Git and record its checksum.
5. Restore the artifact into a fresh disposable target.
6. Verify migration state, row counts by owner, RLS isolation, foreign-key integrity and application health. Do not print row contents.
7. Attach the target references, timestamp, checksum, command/tool version and pass/fail result to the release evidence. Delete the disposable targets after the evidence is reviewed.

If no disposable target or approved backup artifact exists, leave the backup/restore gate blocked.

## Rollback and recovery

- Before every migration deployment, capture the migration version and a provider backup reference.
- Prefer a forward corrective migration. Do not edit or reapply an already-applied migration.
- If application deploy fails, restore the previous application version while keeping the database unchanged.
- If a migration causes a confirmed data-integrity issue, stop writes, preserve logs without private payloads, use the provider recovery workflow on a disposable target first, and obtain explicit approval before any Production restore.
- Validate the recovery on the disposable target with the same policy and health checks before considering Production action.

## Release 1 exit evidence

Release 1 can be marked ready only when the evidence folder contains:

- full automated check output;
- authenticated cross-owner/RLS result;
- Web and Android accessibility/performance result;
- backup checksum and successful disposable restore result;
- migration validation and rollback/recovery rehearsal result;
- one complete personal-use cycle: capture → inbox processing → plan → execute → reminder → daily review → weekly review.

Missing external evidence keeps the gate blocked.
