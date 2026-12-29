# T17 — Knowledge Lite implementation plan

## Context

Omnis already stores Notes in the capture migration, but Knowledge is still a placeholder and the existing capture path is the only Note write surface. T17 adds a complete owner-scoped Note workflow and durable Note-to-Task/Project relationships. It must not duplicate Note text into linked records, and editor navigation must never silently lose edits.

## Recommended approach

Keep Note data and business rules in the Web server/API layer, using the existing Supabase SSR session and shared Zod contracts. Preserve the existing `notes` table and add only the schema needed for Note editing and links. Use raw Markdown in a labeled textarea rather than introducing a rich-editor dependency. Use separate Task-link and Project-link tables so PostgreSQL can enforce ownership through composite foreign keys without a nullable polymorphic target or application-only XOR constraint.

### 1. Database and ownership integrity

Add a new migration after the current migrations:

- Add the owner-aware unique key on `notes(owner_id,id)` needed by composite references; retain its current owner RLS and `deleted_at` lifecycle.
- Add `note_task_links(owner_id,note_id,task_id,created_at)` and `note_project_links(owner_id,note_id,project_id,created_at)` with unique owner/target pairs and composite FKs to `(owner_id,id)` on Notes, Tasks, and Projects. This prevents cross-account links at the database boundary.
- Enable RLS and add owner-only policies for both link tables; add partial indexes for active Note lookup and owner/link traversal.
- Do not cascade-delete Notes, Tasks, or Projects. Soft-deleting a Note hides its links from API reads; deleting a Task or Project removes or hides only its own links according to an explicit owner-scoped operation, never the Note. Add deletion-isolation assertions to SQL tests.
- Resolve the capture mismatch in `apps/web/lib/capture/service.ts`: Note capture currently inserts `source_context`, which the existing `notes` table does not define. Keep the model minimal by removing that unsupported field from the Note insert (unless the inspected contract shows a required consumer that warrants a migration column).

### 2. Shared Note contract

Add `packages/api-contracts/src/note.ts` and export `./note` from `packages/api-contracts/package.json`.

Define strict schemas for:

- Create: optional trimmed title and/or Markdown body; require at least one meaningful value, derive a missing title from the first non-empty Markdown heading/line on the server, and support optional nullable `lifeAreaId` plus an optional idempotency key.
- Update: allow title, `bodyMarkdown`, and `lifeAreaId` independently, including clearing a field with `null` where allowed; reject an update that would leave both title and body empty after merge.
- List: bounded pagination, optional Life Area, and bounded search text for title/body fixture preparation.
- Link replacement/add/remove: UUID arrays with sensible limits; the server verifies every referenced record belongs to the authenticated owner and is not soft-deleted.
- Response DTOs for Note summaries/details and linked Task/Project summaries without embedding or copying Note body into linked records.

### 3. Owner-scoped repository and API

Add `apps/web/lib/notes/repository.ts` following the explicit owner predicates and soft-delete filters in `lib/tasks/repository.ts` and `lib/projects/repository.ts`.

- Implement paginated list, detail with link summaries, create, update, and soft delete.
- Implement link synchronization as one atomic database operation (a PostgreSQL RPC/transaction function is preferred) that validates ownership and active state before replacing the selected link sets. Do not perform a client-side sequence that can leave partial links on failure.
- Reads and writes must scope by `owner_id`, `deleted_at is null`, and active target predicates; map missing references and constraint failures to stable generic errors.
- Keep all Note content in the Note row. Link records store only IDs and timestamps.

Add API routes:

- `GET/POST /api/v1/notes`
- `GET/PATCH/DELETE /api/v1/notes/[id]`
- `PUT /api/v1/notes/[id]/links` (replace both link sets atomically)

Every handler validates JSON safely, gets owner identity only from `auth.getUser()`, validates contracts, and returns structured 401/404/422/403/500 responses. No owner ID is accepted from client input.

### 4. Knowledge Lite editor and recovery

Replace the placeholder in `apps/web/app/knowledge/page.tsx` with a client-side list/editor experience using existing Loading/Empty/Error/Success states, `TextField`, and `Button`.

- Show a bounded Note list and a detail editor for title, raw Markdown body, and Life Area selection; provide create, save, and confirmed soft-delete actions.
- Keep save explicit and visible rather than introducing autosave race/conflict behavior: show `Unsaved changes`, `Saving…`, `Saved`, and a recoverable failure state; disable navigation-sensitive controls while a save is in flight.
- Persist a local draft keyed by Note ID (and a stable new-note key) when fields change; restore it on return/reload, clearly label it as a local draft, and clear it only after confirmed server save. Warn on `beforeunload` only while the editor is dirty. This meets recovery without claiming unsynced changes were saved.
- For titleless Notes, derive a display/title fallback from the first non-empty Markdown line; preserve the raw body exactly as Markdown text.
- Add accessible labels, `aria-describedby`/live status, keyboard-usable link selection, and removable Task/Project link chips. Fetch link candidates from existing Task/Project APIs and persist only selected UUIDs through the links endpoint.
- Do not render Markdown as HTML in this slice; editing and storage are Markdown-compatible without adding a sanitizer/rendering policy.

### 5. Tests and search fixture preparation

Add contract/domain/repository/API/UI source or component tests consistent with the existing Vitest setup:

- Title-only, body-only, first-line heading derivation, whitespace/empty rejection, and Markdown round-trip preservation.
- Draft recovery after reload/navigation, draft clearing only after server success, failed-save retention, dirty navigation warning, and visible save status.
- Cross-account and deleted Task/Project link rejection; duplicate/limit behavior; no content duplication into targets.
- Note soft deletion hides the Note and links without deleting linked Tasks/Projects; target deletion does not delete the Note.
- Bounded Note list/search fixtures for downstream T18 without implementing global search here.
- SQL assertions for RLS, same-owner composite FKs, and deletion isolation; do not claim runtime RLS E2E without a disposable Supabase database.

Update `tasks/todo.md` T17 only after implementation and verification complete.

## Verification

Run focused note contract/domain/repository and page/API tests first, then `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. Verify `/knowledge` in the browser with direct refresh, a narrow viewport, accessibility tree, editor create/edit/save/recovery/link/delete journey, console, and failed network requests. Report database runtime/RLS integration separately if no configured disposable database is available.

## Critical files

`supabase/migrations/202612230008_note_links.sql` (or next available migration number), `supabase/tests/rls-and-seed.sql`, `packages/api-contracts/src/note.ts`, `packages/api-contracts/package.json`, `apps/web/lib/notes/repository.ts`, `apps/web/lib/notes/domain.ts`, `apps/web/app/api/v1/notes/route.ts`, `apps/web/app/api/v1/notes/[id]/route.ts`, `apps/web/app/api/v1/notes/[id]/links/route.ts`, `apps/web/app/knowledge/page.tsx`, `apps/web/app/globals.css`, `apps/web/lib/capture/service.ts`, and focused Note tests.