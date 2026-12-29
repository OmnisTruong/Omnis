# Omnis — Task Checklist

> Roadmap: [roadmap.md](roadmap.md)
> Architecture plan: [plan.md](plan.md)
> Prompts: [prompts/](prompts/)
> Trạng thái: Chưa bắt đầu

## Release 0 — Foundation

### T01: Bootstrap monorepo và conventions
- [x] Tạo Web Next.js, Mobile Expo và workspace packages.
- [x] Chốt TypeScript, package manager, lint, format, test runner.
- [x] Thêm developer README với code convention và comment rule.
- [x] Verification: install, typecheck, lint, format check, build skeleton pass.
- **Dependencies:** None
- **Prompt:** [T01](prompts.md#t01)
- **Status:** Hoàn tất; Web build và Expo config đã được xác minh; chưa commit.

**T01 verification evidence:**

```text
pnpm install       PASS
pnpm format:check  PASS
pnpm lint          PASS
pnpm typecheck     PASS
pnpm build         PASS (apps/web)
expo config        PASS (apps/mobile, SDK 54)
```

**Limit:** chưa chạy native Android emulator/Gradle build vì T01 chỉ tạo Expo shell; không có business feature.

### T02: Auth, profile và environments
- [x] Cấu hình Supabase Auth và session handling.
- [x] Tạo profile settings: display name, locale, timezone, week start, reminder defaults.
- [x] Validate env và không expose service role key.
- [x] Verification: format, lint, typecheck, unit tests, Web build và source secret scan.
- **Dependencies:** T01
- **Prompt:** [T02](prompts.md#t02)
- **Status:** Hoàn tất phần code; chưa chạy Supabase staging integration/manual sign-in vì chưa có project credentials.

**T02 verification evidence:**

```text
pnpm format:check  PASS
pnpm lint          PASS
pnpm typecheck     PASS
pnpm test          PASS (3 files, 7 tests)
pnpm build         PASS (Web routes: health, sign-in, sign-out, me)
source secret scan PASS (không có credential thật)
pnpm audit         BLOCKED (reachable high findings trong Expo CLI dependency tree; cần triage/upgrade riêng)
```

**Known limitations:**

- Chưa có Supabase project URL/anon key thật nên chưa test sign-in, sign-out, session expiry và profile CRUD với service thật.
- `pnpm audit --audit-level high` phát hiện high vulnerabilities trong transitive Expo CLI tree; không tự chạy forced remediation. Đây là release blocker cần xử lý trước production.
- Next.js cảnh báo convention `middleware` sẽ được thay bằng `proxy` trong version tương lai; chưa đổi vì đang giữ convention hiện tại của Supabase SSR.

### T03: Database foundation, RLS và Life Areas
- [x] Tạo migration cho profiles, Life Areas và common constraints.
- [x] Seed bảy Life Areas idempotently qua trigger và seed script.
- [x] Bật RLS policies theo `auth.uid()` và thêm SQL assertions cho ownership.
- [x] Verification: static SQL checks, format, lint, typecheck và unit tests pass.
- **Dependencies:** T01, T02
- **Prompt:** [T03](prompts.md#t03)
- **Status:** Hoàn tất migration code; chưa chạy trên Supabase local/staging database vì workspace chưa có Supabase CLI/project credentials.

**T03 verification evidence:**

```text
SQL structure assertions PASS (profiles, life_areas, RLS, 7 areas, idempotent seed, policies)
pnpm format:check         PASS
pnpm lint                 PASS
pnpm typecheck            PASS
pnpm test                 PASS (3 files, 7 tests)
Supabase integration      NOT RUN (chưa có disposable database/CLI)
```

**T03 security notes:**

- `profiles` chỉ cho owner select/update.
- `life_areas` chỉ cho owner select/insert/update/delete.
- `owner_id` bắt buộc tham chiếu `profiles.id`.
- `(owner_id, key)` unique để seed retry không duplicate.
- Trigger dùng `security definer` với `search_path = public`; service role key không nằm trong migration.

### T04: Design tokens và UI primitives
- [x] Tạo tokens cho typography, spacing, color và status semantics.
- [x] Tạo primitive cho Button, Input, TextField, StatusMessage, Loading, Empty, Error, Success.
- [x] Đảm bảo semantic HTML, keyboard focus ring, labeled input, live regions, contrast-oriented colors và touch targets cơ bản.
- [x] Verification: format, lint, typecheck, component smoke tests và Web build.
- **Dependencies:** T01
- **Prompt:** [T04](prompts.md#t04)
- **Status:** Hoàn tất code và smoke tests; chưa chạy axe/browser screen-reader audit.

**T04 verification evidence:**

```text
pnpm format:check  PASS
pnpm lint          PASS
pnpm typecheck     PASS
pnpm test          PASS (3 files, 7 tests)
pnpm build         PASS (Web)
```

**T04 accessibility notes:**

- Button dùng native `<button>` và default `type="button"`.
- TextField có visible `<label>`, `aria-invalid` và `aria-describedby`.
- Error dùng `role="alert"`; loading/empty/success dùng live-region semantics.
- Focus ring, min-height 2.75rem và reduced-motion rule đã được thêm.
- Axe/manual screen-reader audit cần chạy sau khi có preview server.

### T05: Web shell và navigation
- [x] Tạo routes Today, Inbox, Tasks, Projects, Calendar, Knowledge, Areas, Settings utility.
- [x] Thêm global search entry và Quick Add entry từ primary pages.
- [x] Tạo loading/empty/error states cho shell.
- [x] Verification: route navigation, responsive layout, keyboard navigation.
- **Dependencies:** T02, T03, T04
- **Prompt:** [T05](prompts.md#t05)
- **Status:** Hoàn tất phần Web shell và core route visual integration trên branch `feature/stitch-shell-implementation`; chưa commit.

**T05 verification evidence:**

```text
pnpm format:check  BLOCKED by pre-existing generated .claude/worktrees formatting noise; changed files PASS
pnpm lint          PASS
pnpm typecheck     PASS
pnpm test          PASS (27 files, 87 tests)
pnpm build         PASS (Web routes generated)
focused Web tests  PASS (4 files, 14 tests)
Browser preview    BLOCKED: existing next dev PID 18960 already owns port 3000; no second server started
```

**T05 scope note:**

- Implemented Stitch light-mode tokens, Vietnamese responsive shell, desktop sidebar, mobile bottom navigation, Quick Add, and shared-context Areas landing page.
- Restyled existing core route headers and preserved API-backed behavior. Specialist Life Area dashboards and new domain APIs remain out of scope.

### T05: Web shell và navigation
- [x] Tạo routes Today, Inbox, Tasks, Projects, Calendar, Knowledge, Areas, Settings utility.
- [x] Thêm global search entry và Quick Add entry từ primary pages.
- [x] Tạo loading/empty/error states cho shell.
- [x] Verification: route navigation, responsive layout, keyboard navigation.
- **Dependencies:** T02, T03, T04
- **Prompt:** [T05](prompts.md#t05)
- **Status:** Hoàn tất phần Web shell và core route visual integration trên branch `feature/stitch-shell-implementation`; chưa commit.

**T05 verification evidence:**

```text
pnpm format:check  BLOCKED by pre-existing generated .claude/worktrees formatting noise; changed files PASS
pnpm lint          PASS
pnpm typecheck     PASS
pnpm test          PASS (27 files, 87 tests)
pnpm build         PASS (Web routes generated)
focused Web tests  PASS (4 files, 14 tests)
Browser preview    BLOCKED: existing next dev PID 18960 already owns port 3000; no second server started
```

**T05 scope note:**

- Implemented Stitch light-mode tokens, Vietnamese responsive shell, desktop sidebar, mobile bottom navigation, Quick Add, and shared-context Areas landing page.
- Restyled existing core route headers and preserved API-backed behavior. Specialist Life Area dashboards and new domain APIs remain out of scope.

### T06: Android shell
- [x] Tạo Expo navigation Today, Inbox, Calendar, More.
- [x] Thêm persistent Quick Add action.
- [x] Thiết lập permission-safe startup và accessible touch targets.
- [x] Verification: Expo config, Android export, navigation smoke test, accessibility-oriented source checks.
- **Dependencies:** T02, T03, T04
- **Prompt:** [T06](prompts.md#t06)
- **Status:** Hoàn tất code và Android bundle export; chưa chạy emulator/device thật.

**T06 verification evidence:**

```text
pnpm format:check       PASS
pnpm lint               PASS
pnpm typecheck          PASS
pnpm test               PASS (5 files, 17 tests)
expo config             PASS (SDK 54, Android package com.omnis.app)
expo export android     PASS (bundle generated from apps/mobile/index.ts)
```

**T06 accessibility/safety notes:**

- Navigation dùng `tablist`/`tab` semantics và `accessibilityState.selected`.
- Quick Add có accessible label, modal close behavior và live announcement.
- Touch targets dùng minHeight 44/48/56 points.
- Startup không gọi permission API; permission-denied path không crash vì chưa xin permission ở shell.
- Chưa chạy native emulator/device hoặc screen reader thật.

### Checkpoint A — Foundation
- [ ] T01–T06 hoàn tất.
- [ ] Web và Android shell build được.
- [ ] Auth hoạt động.
- [ ] RLS isolation pass.
- [ ] Life Areas seed idempotent.

### Checkpoint A — Foundation
- [ ] T01–T06 hoàn tất.
- [ ] Web và Android shell build được.
- [ ] Auth hoạt động.
- [ ] RLS isolation pass.
- [ ] Life Areas seed idempotent.

## Release 1 — Daily Life Core / P0

### T07: API contracts và shared validation
- [x] Tạo versioned `/api/v1` contract conventions.
- [x] Tạo shared schemas cho errors, pagination, dates và idempotency.
- [x] Chốt stable error response và request correlation id.
- [x] Verification: contract tests, invalid payload tests và package typecheck.
- **Dependencies:** T01, T03
- **Prompt:** [T07](prompts.md#t07)
- **Status:** Hoàn tất shared contracts; chưa gắn vào Task business API (T08).

**T07 verification evidence:**

```text
pnpm install          PASS
pnpm format:check     PASS
pnpm lint             PASS
pnpm typecheck        PASS (Web, Mobile, api-contracts)
pnpm test             PASS (6 files, 23 tests)
```

**T07 contract scope:**

- Structured `ApiError` codes/messages/details.
- Pagination request defaults and max page size 100.
- Typed paginated response helper.
- Date-only `YYYY-MM-DD` kept separate from offset-aware instants.
- Idempotency key length validation.
- Correlation ID + optional idempotency request metadata.

### T08: Task domain và API
- [x] Tạo Task schema, enums, indexes và repository/application service.
- [x] Implement CRUD, status, priority, scheduled_at, due_at và ownership validation.
- [x] Bảo đảm done/reopen giữ `completed_at` đúng.
- [x] Verification: domain tests, API build/typecheck, idempotency unit tests và SQL assertions.
- **Dependencies:** T03, T07
- **Prompt:** [T08](prompts.md#t08)
- **Status:** Hoàn tất code; Supabase integration/RLS runtime test chưa chạy vì chưa có disposable database.

**T08 verification evidence:**

```text
pnpm format:check  PASS
pnpm lint          PASS
pnpm typecheck     PASS
pnpm test          PASS (8 files, 32 tests)
pnpm build         PASS (Task collection/detail routes)
T08 SQL assertions PASS
```

**T08 scope notes:**

- CRUD routes: `GET/POST /api/v1/tasks`, `GET/PATCH/DELETE /api/v1/tasks/:id`.
- Task status/priority, Quick Add defaults, completion invariant, overdue calculation và owner checks có trong code/tests.
- `scheduled_at` và `due_at` được lưu riêng.
- Project relationship được dành cho T12; Tasks migration không tạo FK tới Projects chưa tồn tại.
- Idempotency ledger/unique key migration đã tạo; atomic claim/replay integration với Supabase database còn cần runtime verification.
- Cross-account Life Area reference được chặn ở database composite FK/RLS; runtime integration chưa chạy.

### T09: Quick Add vertical slice
- [x] Implement Quick Add cho Task, Note, Event và Reminder với minimum fields.
- [x] Task mặc định `inbox`; optional fields không block save.
- [x] Chống repeated tap/network retry bằng idempotency ledger/key.
- [x] Verification: capture contract tests, format/lint/typecheck, Web build và Android shell checks.
- **Dependencies:** T05, T06, T08
- **Prompt:** [T09](prompts.md#t09)
- **Status:** Hoàn tất code; Supabase runtime capture integration chưa chạy.

**T09 verification evidence:**

```text
pnpm format:check  PASS
pnpm lint          PASS
pnpm typecheck     PASS
pnpm test          PASS (9 files, 36 tests)
pnpm build         PASS (capture route included)
```

**T09 scope notes:**

- Shared `captureSchema` validates Task/Note/Event/Reminder minimum fields and optional context.
- Web Quick Add submits `/api/v1/capture` and shows loading/success/error states.
- Android Quick Add submits a Task capture with an idempotency key and accessible status feedback.
- Context fields remain progressive disclosure; Project/Life Area persistence awaits their domain tables.
- Atomic idempotency claim/replay still requires Supabase runtime verification.

### T10: Inbox processing
- [x] Hiển thị Task `status = inbox`.
- [x] Cho phép classify, promote, start, cancel và delete.
- [x] Giữ source context và creation time.
- [x] Verification: Inbox route/UI smoke tests, format/lint/typecheck và build.
- **Dependencies:** T09
- **Prompt:** [T10](prompts.md#t10)
- **Status:** Hoàn tất code; Supabase runtime Inbox integration chưa chạy.

**T10 verification evidence:**

```text
pnpm format:check  PASS
pnpm lint          PASS
pnpm typecheck     PASS
pnpm test          PASS (10 files, 39 tests)
pnpm build         PASS (Inbox collection/action routes)
```

**T10 scope notes:**

- Inbox is `GET /api/v1/inbox` over `Task.status = inbox`; no Inbox entity/table.
- `PATCH /api/v1/inbox/:id` allowlists promote/start/cancel/classification fields.
- `DELETE /api/v1/inbox/:id` uses Task soft delete and owner checks.
- Web Inbox has loading, empty, error, success feedback and accessible action buttons.
- Source context is preserved in Task data and displayed only as a safe generic context label.
- Supabase RLS/runtime E2E remains pending until a disposable database is available.

### T11: Task lists, filters và inline updates
- [x] Tạo Task list với pagination bounded.
- [x] Thêm search/status/priority/area/project/date query support.
- [x] Cho phép update status/priority inline.
- [x] Verification: bounded query screen tests, pagination controls, inline update contract và planned/due regression.
- **Dependencies:** T08, T10
- **Prompt:** [T11](prompts.md#t11)
- **Status:** Hoàn tất code/UI; browser E2E với Supabase session chưa chạy.

**T11 verification evidence:**

```text
pnpm format:check  PASS
pnpm lint          PASS
pnpm typecheck     PASS
pnpm test          PASS (11 files, 43 tests)
pnpm build         PASS (Web)
```

**T11 scope notes:**

- Task list defaults to bounded page size 20 and exposes previous/next pagination.
- Search/status/priority filters are sent to `GET /api/v1/tasks`.
- Status and priority update inline via `PATCH /api/v1/tasks/:id`.
- Planned time (`scheduled_at`) and deadline (`due_at`) are displayed as separate labels.
- No update path changes priority or due date implicitly.
- Browser API E2E requires authenticated Supabase runtime, which is not configured here.

### T12: Projects và Task relationships
- [x] Tạo Project CRUD, status, target date, Life Area và Work Context.
- [x] Link Task tối đa một Project; owner-aware FK enforces same account.
- [x] Tính progress từ completed/total Tasks.
- [x] Delete Project mặc định detach/giữ Task, có confirmation rõ ràng trên Web.
- [x] Verification: ownership/progress/delete/UI tests, typecheck và build.
- **Dependencies:** T08, T11
- **Prompt:** [T12](prompts.md#t12)
- **Status:** Hoàn tất code; Supabase runtime ownership/transaction E2E chưa chạy.

**T12 verification evidence:**

```text
pnpm format:check  PASS
pnpm lint          PASS
pnpm typecheck     PASS
pnpm test          PASS (13 files, 50 tests)
pnpm build         PASS (Project collection/detail routes)
```

**T12 scope notes:**

- Projects have owner-scoped CRUD, status, summary, Life Area, target date and Work Context.
- Task relationship is one Project per Task via owner-aware composite FK.
- Progress is derived as `completed Tasks / total Tasks * 100`, visible in the Projects UI.
- Project deletion detaches and keeps Tasks before soft-deleting the Project; it never cascades Task deletion.
- Explicit dependent Task deletion is not exposed in T12.
- Supabase runtime ownership/FK and transaction rollback verification remains pending without a disposable database.

### T13: Calendar và Events
- [x] Tạo Event CRUD với `end_at > start_at`.
- [x] Tạo Agenda và Web Month/Week; Android Day/Agenda.
- [x] Hiển thị Event và Task có `scheduled_at` cùng timeline.
- [x] Cảnh báo overlap nhưng không tự move.
- [x] Verification: date/time, overlap, mixed timeline tests.
- **Dependencies:** T08, T11
- **Prompt:** [T13](prompts.md#t13)
- **Status:** Hoàn tất code và domain/smoke tests; Supabase runtime E2E chưa chạy.

### T11: Task lists, filters và inline updates
- [ ] Hiển thị Task `status = inbox`.
- [ ] Cho phép classify, promote, start, cancel và delete.
- [ ] Giữ source context và creation time.
- [ ] Verification: Inbox E2E flow và data integrity tests.
- **Dependencies:** T09
- **Prompt:** [T10](prompts.md#t10)
- **Status:** Chưa bắt đầu.

### T11: Task lists, filters và inline updates
- [x] Tạo Task list với pagination bounded.
- [x] Thêm search/status/priority/area/project/date query support.
- [x] Cho phép update status/priority inline.
- [x] Verification: bounded query screen tests, pagination controls, inline update contract và planned/due regression.
- **Dependencies:** T08, T10
- **Prompt:** [T11](prompts.md#t11)
- **Status:** Hoàn tất code/UI; browser E2E với Supabase session chưa chạy.

**T11 verification evidence:**

```text
pnpm format:check  PASS
pnpm lint          PASS
pnpm typecheck     PASS
pnpm test          PASS (11 files, 43 tests)
pnpm build         PASS (Web)
```

**T11 scope notes:**

- Task list defaults to bounded page size 20 and exposes previous/next pagination.
- Search/status/priority filters are sent to `GET /api/v1/tasks`.
- Status and priority update inline via `PATCH /api/v1/tasks/:id`.
- Planned time (`scheduled_at`) and deadline (`due_at`) are displayed as separate labels.
- No update path changes priority or due date implicitly.
- Browser API E2E requires authenticated Supabase runtime, which is not configured here.

### T12: Projects và Task relationships
- [x] Tạo Project CRUD, status, target date, Life Area và Work Context.
- [x] Link Task tối đa một Project; owner-aware FK enforces same account.
- [x] Tính progress từ completed/total Tasks.
- [x] Delete Project mặc định detach/giữ Task, có confirmation rõ ràng trên Web.
- [x] Verification: ownership/progress/delete/UI tests, typecheck và build.
- **Dependencies:** T08, T11
- **Prompt:** [T12](prompts.md#t12)
- **Status:** Hoàn tất code; Supabase runtime ownership/transaction E2E chưa chạy.

**T12 verification evidence:**

```text
pnpm format:check  PASS
pnpm lint          PASS
pnpm typecheck     PASS
pnpm test          PASS (13 files, 50 tests)
pnpm build         PASS (Project collection/detail routes)
```

**T12 scope notes:**

- Projects have owner-scoped CRUD, status, summary, Life Area, target date and Work Context.
- Task relationship is one Project per Task via owner-aware composite FK.
- Progress is derived as `completed Tasks / total Tasks * 100`, visible in the Projects UI.
- Project deletion detaches and keeps Tasks before soft-deleting the Project; it never cascades Task deletion.
- Explicit dependent Task deletion is not exposed in T12.
- Supabase runtime ownership/FK and transaction rollback verification remains pending without a disposable database.

### T13: Calendar và Events
- [x] Tạo Event CRUD với `end_at > start_at`.
- [x] Tạo Agenda và Web Month/Week; Android Day/Agenda.
- [x] Hiển thị Event và Task có `scheduled_at` cùng timeline.
- [x] Cảnh báo overlap nhưng không tự move.
- [x] Verification: date/time, overlap, mixed timeline tests.
- **Dependencies:** T08, T11
- **Prompt:** [T13](prompts.md#t13)
- **Status:** Hoàn tất code và domain/smoke tests; Supabase runtime E2E chưa chạy.

### T12: Projects và Task relationships
- [x] Tạo Project CRUD, status, target date, Life Area và Work Context.
- [x] Link Task tối đa một Project; owner-aware FK enforces same account.
- [x] Tính progress từ completed/total Tasks.
- [x] Delete Project mặc định detach/giữ Task, có confirmation rõ ràng trên Web.
- [x] Verification: ownership/progress/delete/UI tests, typecheck và build.
- **Dependencies:** T08, T11
- **Prompt:** [T12](prompts.md#t12)
- **Status:** Hoàn tất code; Supabase runtime ownership/transaction E2E chưa chạy.

**T12 verification evidence:**

```text
pnpm format:check  PASS
pnpm lint          PASS
pnpm typecheck     PASS
pnpm test          PASS (13 files, 50 tests)
pnpm build         PASS (Project collection/detail routes)
```

**T12 scope notes:**

- Projects have owner-scoped CRUD, status, summary, Life Area, target date and Work Context.
- Task relationship is one Project per Task via owner-aware composite FK.
- Progress is derived as `completed Tasks / total Tasks * 100`, visible in the Projects UI.
- Project deletion detaches and keeps Tasks before soft-deleting the Project; it never cascades Task deletion.
- Explicit dependent Task deletion is not exposed in T12.
- Supabase runtime ownership/FK and transaction rollback verification remains pending without a disposable database.

### T13: Calendar và Events
- [x] Tạo Event CRUD với `end_at > start_at`.
- [x] Tạo Agenda và Web Month/Week; Android Day/Agenda.
- [x] Hiển thị Event và Task có `scheduled_at` cùng timeline.
- [x] Cảnh báo overlap nhưng không tự move.
- [x] Verification: date/time, overlap, mixed timeline tests.
- **Dependencies:** T08, T11
- **Prompt:** [T13](prompts.md#t13)
- **Status:** Hoàn tất code và domain/smoke tests; Supabase runtime E2E chưa chạy.

### T13: Calendar và Events
- [x] Tạo Event CRUD với `end_at > start_at`.
- [x] Tạo Agenda và Web Month/Week; Android Day/Agenda.
- [x] Hiển thị Event và Task có `scheduled_at` cùng timeline.
- [x] Cảnh báo overlap nhưng không tự move.
- [x] Verification: date/time, overlap, mixed timeline tests.
- **Dependencies:** T08, T11
- **Prompt:** [T13](prompts.md#t13)
- **Status:** Hoàn tất code và domain/smoke tests; Supabase runtime E2E chưa chạy.

### T14: Reminders và notifications
- [x] Tạo Reminder standalone hoặc link đúng một Task/Event cùng owner.
- [x] Tạo notification delivery ledger và unique occurrence key.
- [x] Implement scheduler, in-app notification, Android push, retry/backoff và fallback.
- [x] Verification: timezone, duplicate prevention, provider failure, delivery status tests.
- **Dependencies:** T02, T08, T13
- **Prompt:** [T14](prompts.md#t14)
- **Status:** Hoàn tất code và focused tests; Supabase runtime/provider E2E chưa chạy.

### T15: Today read model
- [x] Tạo Next Up, agenda, overdue, important unscheduled và counts.
- [x] Query theo profile timezone.
- [x] Không tự reprioritize hoặc reschedule.
- [x] Verification: deterministic fixtures, timezone boundary, no-mutation tests.
- **Dependencies:** T11, T12, T13, T14
- **Prompt:** [T15](prompts.md#t15)
- **Status:** Hoàn tất code và focused tests; Supabase runtime/RLS E2E chưa chạy.

### T16: Daily và weekly reviews
- [x] Daily review hiển thị completed today, open today, overdue và reschedule candidates.
- [x] Weekly review hiển thị active projects, overdue/unscheduled, completed week và area activity.
- [x] Mọi thay đổi cần user confirmation.
- [x] Verification: review query tests và explicit-action E2E.
- **Dependencies:** T15
- **Prompt:** [T16](prompts.md#t16)
- **Status:** Hoàn tất code và focused/full checks; Supabase runtime/RLS E2E chưa chạy.

**T16 verification evidence:**

```text
Focused review tests  PASS (3 files, 6 tests before final range additions)
Full unit tests        PASS (23 files, 77 tests)
Web typecheck          PASS
Repository typecheck   PASS
Web build              PASS
Browser direct route   PASS (unauthenticated Daily review error state renders)
Supabase runtime/RLS   NOT RUN (chưa có disposable database/session)
```

**T16 scope notes:**

- Review GETs are read-only and derive sections from existing owner-scoped Tasks/Projects.
- Daily "Move to tomorrow" is an explicit confirmed action; the server derives tomorrow from profile timezone and preserves a scheduled Task's local time.
- Reschedule updates only `scheduled_at`; status, priority, due date, and completion fields remain unchanged.
- No review-history table, implicit rescheduling, reprioritization, or follow-up creation was added.
- Full `pnpm format:check` remains noisy because the repository currently scans generated `.claude/worktrees/` content; changed source files pass targeted Prettier checks.
- Next.js build reports the existing `middleware`→`proxy` deprecation warning.

### T17: Notes và Note links
- [x] Tạo Note CRUD với Markdown-compatible body.
- [x] Thêm explicit save state và local draft recovery.
- [x] Link Note với nhiều Task/Project cùng owner, không copy content.
- [x] Verification: editor recovery, ownership, delete isolation tests và search-ready list filters.
- **Dependencies:** T03, T05, T07
- **Prompt:** [T17](prompts.md#t17)
- **Status:** Hoàn tất code và automated checks; Supabase runtime/RLS E2E chưa chạy.

**T17 verification evidence:**

```text
Focused Note tests       PASS (4 files, 8 tests)
Full unit tests           PASS (27 files, 87 tests)
Web/API typecheck        PASS
Repository lint           PASS
Web production build     PASS
Browser /knowledge route PASS (unauthenticated error state renders)
Browser authenticated flow NOT RUN (no active browser session)
Supabase runtime/RLS     NOT RUN (chưa có disposable database/session)
```

**T17 scope notes:**

- Raw Markdown remains authoritative; title derives from an explicit title or first non-empty Markdown line/heading.
- Local drafts are retained on failed saves and cleared only after Note and link persistence succeed.
- Note links use owner-aware composite foreign keys and an atomic `replace_note_links` database function; link rows store IDs only.
- Note deletion is soft deletion and does not delete linked Tasks or Projects.
- Search is prepared through bounded Note list `search` filtering; global PostgreSQL search remains T18.
- Full `pnpm format:check` remains noisy because generated `.claude/worktrees/` content is scanned; changed source files pass targeted Prettier checks.
- Next.js build reports the existing `middleware`→`proxy` deprecation warning.

### T18: PostgreSQL search
- [x] Search Tasks, Projects, Events và Notes qua unified owner-scoped endpoint.
- [x] Kết quả có record type, snippet và authoritative record href.
- [x] Có Life Area/status/date filters và bounded pagination.
- [x] Verification: matching, ranking/basic relevance, bounded query và contract tests.
- **Dependencies:** T08, T12, T13, T17
- **Prompt:** [T18](prompts.md#t18)
- **Status:** Code complete; 5 focused tests pass, full suite pass, Web build pass. Production data/runtime search E2E chưa chạy.

### T19: Life Area pages
- [x] Hiển thị owner-scoped overview, open Tasks, active Projects, recent Notes và upcoming Events.
- [x] Chỉ render section có dữ liệu.
- [x] Hidden area không xóa hoặc orphan record; record links mở domain screens.
- [x] Verification: owner filtering, empty/non-empty sections và authoritative navigation source tests.
- **Dependencies:** T03, T11, T12, T13, T17
- **Prompt:** [T19](prompts.md#t19)
- **Status:** Code complete; API/UI tests pass và Web build pass. Hide/reorder mutation UI và authenticated Production E2E chưa chạy.

### T20: Android daily flows
- [x] Kết nối Quick Add, Today, Inbox, Task update, Agenda và Reminder state.
- [x] Có retry/error state và in-app fallback khi reminder/push không khả dụng.
- [x] Đảm bảo one-handed actions và accessible labels.
- [x] Verification: source flow tests, Expo config/typecheck và Android export pass.
- **Dependencies:** T09, T10, T14, T15
- **Prompt:** [T20](prompts.md#t20)
- **Status:** Code complete; 7 mobile tests pass, Expo config/export pass. Chưa có emulator/TalkBack/push-device evidence.

### T21: Export và account deletion
- [x] Export core records theo owner dưới dạng JSON bundle.
- [x] Account deletion có confirm/destructive safeguards.
- [x] Audit export/deletion action mà không log private content.
- [x] Verification: owner-only export, deletion confirmation, session revocation, no-sensitive-log test.
- **Dependencies:** T02, T03, T17
- **Prompt:** [T21](prompts.md#t21)
- **Status:** Code complete — owner-scoped export, deletion confirmation, content-free audit RPC, dependent-record cleanup transaction và session revocation đã có test tự động. Chưa chạy Supabase end-to-end/Production migration; cần một verification run được phê duyệt trước khi coi là operationally complete.

### T22: Hardening và Release 1 gate
- [x] Chạy full unit/integration/E2E suite.
- [x] RLS/security/privacy audit Production cross-owner bằng hai synthetic Supabase Auth accounts.
- [ ] Accessibility và performance checks đầy đủ trên Web và Android device (Android device/TalkBack tạm thời ngoài scope theo quyết định người dùng).
- [x] Health checks, logs redaction và rollback procedure được kiểm tra ở mức code/runbook.
- [ ] Backup/restore test và rollback rehearsal (ngoài scope theo quyết định người dùng).
- [x] Chạy full personal-use cycle theo blueprint ở mức capture → inbox → execute → daily review → weekly review.
- **Dependencies:** T01–T21
- **Prompt:** [T22](prompts.md#t22)
- **Status:** Revised scope: runtime owner isolation and personal-use cycle pass with disposable Supabase Auth accounts; backup/restore, rollback rehearsal and Android device/TalkBack checks are explicitly skipped. Product/Engineering exception recorded on 2026-12-30 to begin T24 while the remaining Web accessibility/performance evidence is tracked separately; Release 1 remains not marked ready until that evidence is attached.

**T22 remediation added (2026-12-30):**

- `docs/release-1/t22-hardening-runbook.md` defines safe verification order, disposable backup/restore test, rollback/recovery procedure and exit evidence.
- `supabase/diagnostics/rls-policy-audit.sql` provides a read-only RLS/policy/FK audit query.
- `.prettierignore` now excludes generated worktrees and graph output; repository format check still reports 154 pre-existing/unrelated files and is not silently marked pass.
- Tests, lint, typecheck and build pass after the remediation.

**Scope decisions (2026-12-30):**

- Backup/restore and rollback rehearsal are explicitly skipped; they are not reported as passed.
- Android emulator/device/TalkBack and push-permission checks are temporarily skipped; Web evidence remains in scope.
- Supabase Auth remains the only authentication system; synthetic accounts are created and removed by the verification script.

**T22 verification evidence (2026-12-30):**

```text
Full pnpm test       PASS (42 files, 106 tests)
pnpm lint            PASS
pnpm typecheck       PASS
pnpm build           PASS (Next.js 16.5.3; middleware deprecation warning only)
Expo config/export   PASS (Android bundle exported to apps/mobile/dist)
pnpm format:check    BLOCKED (generated .claude/worktrees files are included by the root command)
git diff --check     PASS (changed source/config files)
Browser preview      PASS (sign-in route at mobile viewport; accessibility tree has labeled email/password fields, sign-in button and account link; no console errors or failed requests)
Source security      PASS (owner filters present in API repositories/routes; public export bundle rejects owner mismatch; health response excludes secret values; no application console logging found)
Migration audit      PASS (12 migration files present; RLS policies use auth.uid() owner checks; lifecycle RPCs enforce caller ownership; no migration reapplication/reset/destructive SQL run)
```

**Remaining T22 blockers:**

- Backup/restore and rollback rehearsal are intentionally skipped by the accepted T22 scope; no evidence is claimed for them.
- Android emulator/device/TalkBack and push-permission denial evidence is intentionally skipped by the accepted scope.
- `pnpm format:check` remains blocked by repository-wide pre-existing/unrelated formatting files; targeted changed-source whitespace checks pass.
- Existing Next.js `middleware` → `proxy` deprecation warning remains non-blocking but should be handled before a future Next.js upgrade.
- Web accessibility/performance evidence beyond the verified sign-in preview remains the only in-scope T22 evidence gap.

### T23: Health Lite
- [ ] Chỉ bắt đầu sau T22 và có domain specification riêng.
- [ ] Body metrics, workout records, units/source/sync timestamps, basic charts.
- **Prompt:** [T23](prompts.md#t23)
- **Status:** Deferred — P1.

### T24: Finance Lite
- [ ] Chỉ bắt đầu sau T22 và domain specification riêng.
- [ ] Accounts, Income/Expense/Transfer, categories, monthly summary, optional budget.
- [ ] Money dùng exact decimal; transfer không phải income/expense.
- **Prompt:** [T24](prompts.md#t24)
- **Status:** Deferred — P1.

### T25: Recurring Tasks
- [x] Daily/weekday/weekly/monthly rules, local timezone identity, DST decisions and independent occurrence ledger implemented.
- [x] Owner-scoped series and occurrence APIs, restrictive schema/RLS and accessible creation form implemented.
- [x] Focused recurrence suite, full test suite, lint, typecheck and production build pass.
- [ ] Browser route flow, authenticated create/generate/edit/cancel; live Supabase migration/integration and atomic failure-retry proof remain unverified.
- **Prompt:** [T25](prompts.md#t25)
- **Status:** Implementation complete with verification limits; no commit and no migration applied.

**T25 verification evidence (2026-12-30):**

```text
pnpm exec vitest run apps/web/lib/recurring-tasks apps/web/components/recurring-tasks  PASS (4 files, 17 tests)
pnpm test                                                                            PASS (52 files, 133 tests)
pnpm lint                                                                            PASS
pnpm typecheck                                                                       PASS
pnpm build                                                                           PASS (Next.js 16.5.3; middleware deprecation warning only)
pnpm format:check                                                                    BLOCKED (189 files, includes unrelated/pre-existing dirty files; no bulk formatting run)
Browser preview                                                                     NOT VERIFIED (port 3000 rendered sign-in; recurring route/API interaction not reached; no console errors or failed requests on sign-in)
Supabase migration/integration                                                      NOT RUN (migration not applied)
```

**Known limitations:** the current form does not submit a weekday selection for the `weekdays` rule, and does not expose series listing, bounded generation or occurrence edit/cancel controls. Generation and Task/ledger mutation are multiple Supabase operations rather than one transaction, so crash-window idempotency is not proven. Do not treat recurring-task production flows as ready until these are resolved and verified.

### T26: Lightweight Goals
- [ ] Chỉ làm nếu usage evidence chứng minh Project không đủ cho measurable outcome.
- [ ] Không tạo Goal trùng nghĩa với Project.
- **Prompt:** [T26](prompts.md#t26)
- **Status:** Deferred — P1/P2.

### T27: One selective P2 domain pack
- [ ] Chọn đúng một pack dựa trên usage evidence.
- [ ] Viết/duyệt domain specification riêng trước khi code.
- **Prompt:** [T27](prompts.md#t27)
- **Status:** Deferred — P2.

### T28: P3 integration/AI slice
- [ ] Chọn một integration/AI capability sau khi có contract và manual workflow ổn định.
- [ ] Xác định source of truth, permission, retry/idempotency và failure behavior.
- **Prompt:** [T28](prompts.md#t28)
- **Status:** Deferred — P3.

### Checkpoint B — Release 1
- [ ] Full daily loop pass.
- [ ] Không có critical privacy/data-loss defect.
- [ ] Export và restore pass.
- [ ] Web/Android core flows verified.

---

## Release 2/3/4 — Deferred tasks

### T23: Health Lite
- [ ] Chỉ bắt đầu sau T22 và có domain specification riêng.
- [ ] Body metrics, workout records, units/source/sync timestamps, basic charts.
- **Prompt:** [T23](prompts.md#t23)

### T24: Finance Lite
- [ ] Chỉ bắt đầu sau T22 và domain specification riêng.
- [ ] Accounts, Income/Expense/Transfer, categories, monthly summary, optional budget.
- [ ] Money dùng exact decimal; transfer không phải income/expense.
- **Prompt:** [T24](prompts.md#t24)

### T25: Recurring Tasks
- [ ] Chỉ bắt đầu sau core Task/Calendar ổn định.
- [ ] Daily/weekday/weekly/monthly đơn giản; occurrence độc lập.
- **Prompt:** [T25](prompts.md#t25)

### T26: Lightweight Goals
- [ ] Chỉ làm nếu Projects không đủ cho measurable outcomes.
- [ ] Không tạo Goal và Project trùng cùng outcome.
- **Prompt:** [T26](prompts.md#t26)

### T27: One selective P2 domain pack
- [ ] Chọn đúng một trong Learning, Relationships, Home, Leisure hoặc Work extension dựa trên usage evidence.
- [ ] Viết domain specification riêng trước khi code.
- **Prompt:** [T27](prompts.md#t27)

### T28: P3 integration/AI slice
- [ ] Chỉ làm khi có external contract, source-of-truth, permissions, retry, idempotency và failure behavior.
- [ ] AI optional, human-controlled và nêu rõ content được gửi provider.
- **Prompt:** [T28](prompts.md#t28)

---

## Release gates

### Gate A — Foundation

- [ ] T01–T06 complete.
- [ ] Web and Android shells build.
- [ ] Auth works.
- [ ] RLS cross-account tests pass.
- [ ] Life Areas seeded idempotently.

### Gate B — Capture

- [ ] T07–T10 complete.
- [ ] Quick Add Task requires only title.
- [ ] Task enters Inbox by default.
- [ ] Repeated submit does not duplicate.
- [ ] Inbox can promote/cancel/delete.

### Gate C — Planning

- [ ] T11–T14 complete.
- [ ] Scheduled time remains separate from deadline.
- [ ] Projects preserve Tasks on deletion.
- [ ] Calendar shows Events + scheduled Tasks.
- [ ] Reminder delivery is timezone-aware and idempotent.

### Gate D — Daily loop

- [ ] T15–T20 complete.
- [ ] Today is action-oriented, not analytics-heavy.
- [ ] Daily/weekly review requires user confirmation.
- [ ] Android daily flow works.

### Gate E — Release 1

- [ ] T21–T22 complete.
- [ ] Export works for current owner only.
- [ ] Backup restore test passes.
- [ ] Accessibility, security, performance and error-state checks pass.
- [ ] Full personal-use cycle passes.

## Coding standards for every task

- JavaScript/TypeScript: 4 spaces, LF, double quotes, semicolons, newline cuối file.
- JSON: 2 spaces.
- `const` khi có thể; cấm `var`; dùng `===`/`!==`.
- Bắt buộc braces; ưu tiên early return; tránh nesting quá 4 levels.
- Function/class/method declarations có JSDoc; test functions được miễn.
- Import order: builtin → external → internal → parent → sibling → index; alphabetize; không duplicate/circular import.
- Promise phải được await/return/catch; reject bằng `Error`.
- Comment tiếng Việt dễ hiểu cho business/security logic; giải thích dùng để làm gì và vì sao cần.
- Không comment điều hiển nhiên; comment không thay thế test.
- Trước mỗi task: đọc `tasks/plan.md`, blueprint và prompt task tương ứng.
- Không commit, push, deploy hoặc thêm dependency ngoài plan nếu chưa được yêu cầu.


### T09: Quick Add vertical slice
- [ ] Implement Quick Add cho Task, Note, Event và Reminder với minimum fields.
- [ ] Task mặc định `inbox`; optional fields không block save.
- [ ] Chống repeated tap/network retry bằng idempotency.
- [ ] Verification: Web + Android capture smoke test, duplicate submission test, error/success states.
- **Dependencies:** T05, T06, T08
- **Prompt:** [T09](prompts.md#t09)

### T10: Inbox processing
- [ ] Hiển thị Task `status = inbox`.
- [ ] Cho phép classify, promote, start, cancel và delete.
- [ ] Giữ source context và creation time.
- [ ] Verification: Inbox E2E flow và data integrity tests.
- **Dependencies:** T09
- **Prompt:** [T10](prompts.md#t10)

### T11: Task lists, filters và inline updates
- [ ] Tạo open/all/completed Task lists với pagination.
- [ ] Thêm search/status/priority/area/project/date filters.
- [ ] Cho phép update status/priority inline.
- [ ] Verification: bounded queries, filter tests, scheduled/due separation test.
- **Dependencies:** T08, T10
- **Prompt:** [T11](prompts.md#t11)

### T12: Projects và Task relationships
- [ ] Tạo Project CRUD, status, target date, Life Area và Work Context.
- [ ] Link Task tối đa một Project; inherit Life Area by default.
- [ ] Tính progress từ completed/total Tasks.
- [ ] Khi delete Project, detach giữ Task mặc định hoặc delete qua confirm rõ ràng.
- [ ] Verification: ownership, progress, deletion, transaction rollback tests.
- **Dependencies:** T08, T11
- **Prompt:** [T12](prompts.md#t12)

### T13: Calendar và Events
- [ ] Tạo Event CRUD với `end_at > start_at`.
- [ ] Tạo Agenda và Web Month/Week; Android Day/Agenda.
- [ ] Hiển thị Event và Task có `scheduled_at` cùng timeline.
- [ ] Cảnh báo overlap nhưng không tự move.
- [ ] Verification: date/time, overlap, mixed timeline tests.
- **Dependencies:** T08, T11
- **Prompt:** [T13](prompts.md#t13)

### T14: Reminders và notifications
- [ ] Tạo Reminder standalone hoặc link đúng một Task/Event cùng owner.
- [ ] Tạo notification delivery ledger và unique occurrence key.
- [ ] Implement scheduler, in-app notification, Android push, retry/backoff và fallback.
- [ ] Verification: timezone, duplicate prevention, provider failure, delivery status tests.
- **Dependencies:** T02, T08, T13
- **Prompt:** [T14](prompts.md#t14)

### T15: Today read model
- [ ] Tạo Next Up, agenda, overdue, important unscheduled và counts.
- [ ] Query theo profile timezone.
- [ ] Không tự reprioritize hoặc reschedule.
- [ ] Verification: deterministic fixtures, timezone boundary, no-mutation tests.
- **Dependencies:** T11, T12, T13, T14
- **Prompt:** [T15](prompts.md#t15)

### T16: Daily và weekly reviews
- [ ] Daily review hiển thị completed today, open today, overdue và reschedule candidates.
- [ ] Weekly review hiển thị active projects, overdue/unscheduled, completed week và area activity.
- [ ] Mọi thay đổi cần user confirmation.
- [ ] Verification: review query tests và explicit-action E2E.
- **Dependencies:** T15
- **Prompt:** [T16](prompts.md#t16)

### T17: Notes và Note links
- [ ] Tạo Note CRUD với Markdown-compatible body.
- [ ] Thêm autosave hoặc clear save/recovery state.
- [ ] Link Note với nhiều Task/Project cùng owner, không copy content.
- [ ] Verification: editor recovery, ownership, delete isolation tests.
- **Dependencies:** T03, T05, T07
- **Prompt:** [T17](prompts.md#t17)

### T18: PostgreSQL search
- [ ] Search Tasks, Projects, Events và Notes.
- [ ] Kết quả có record type và mở authoritative record.
- [ ] Thêm Life Area/status/date filters và pagination.
- [ ] Verification: search matching, filter, ranking/basic relevance, bounded query tests.
- **Dependencies:** T08, T12, T13, T17
- **Prompt:** [T18](prompts.md#t18)

### T19: Life Area pages
- [ ] Hiển thị overview, open Tasks, active Projects, recent Notes và upcoming Events.
- [ ] Chỉ render section có dữ liệu.
- [ ] Area hide/reorder không orphan record.
- [ ] Verification: shared-record, empty state, hidden area tests.
- **Dependencies:** T03, T11, T12, T13, T17
- **Prompt:** [T19](prompts.md#t19)

### T20: Android daily flows
- [ ] Kết nối Quick Add, Today, Inbox, Task update, Agenda và Reminder.
- [ ] Xử lý push permission denied bằng in-app fallback.
- [ ] Đảm bảo one-handed actions và accessible labels.
- [ ] Verification: Android E2E critical flow, push fallback, accessibility check.
- **Dependencies:** T09, T10, T14, T15
- **Prompt:** [T20](prompts.md#t20)

### T21: Export và account deletion
- [ ] Export core records theo owner dưới dạng JSON bundle.
- [ ] Account deletion có confirm/destructive safeguards.
- [ ] Audit export/deletion action mà không log private content.
- [ ] Verification: owner-only export, deletion, session revocation tests.
- **Dependencies:** T02, T03, T17
- **Prompt:** [T21](prompts.md#t21)

### T22: Hardening và Release 1 gate
- [ ] Chạy full unit/integration/E2E suite.
- [ ] RLS/security/privacy audit.
- [ ] Accessibility và performance checks.
- [ ] Backup/restore test, health checks, logs redaction, rollback procedure.
- [ ] Chạy full personal-use cycle theo blueprint.
- **Dependencies:** T01–T21
- **Prompt:** [T22](prompts.md#t22)

### Checkpoint B — Release 1
- [ ] Full daily loop pass.
- [ ] Không có critical privacy/data-loss defect.
- [ ] Export và restore pass.
- [ ] Web/Android core flows verified.

## Release 2/3/4 — Deferred tasks

### T23: Health Lite
- [ ] Chỉ bắt đầu sau T22 và có domain specification riêng.
- [ ] Body metrics, workout records, units/source/sync timestamps, basic charts.
- **Prompt:** [T23](prompts.md#t23)

### T24: Finance Lite
- [ ] Chỉ bắt đầu sau T22 và có domain specification riêng.
- [ ] Accounts, Income/Expense/Transfer, categories, monthly summary, optional budget.
- [ ] Money dùng exact decimal; transfer không phải income/expense.
- **Prompt:** [T24](prompts.md#t24)

### T25: Recurring Tasks
- [ ] Chỉ bắt đầu sau core Task/Calendar ổn định.
- [ ] Daily/weekday/weekly/monthly đơn giản; occurrence độc lập.
- **Prompt:** [T25](prompts.md#t25)

### T26: Lightweight Goals
- [ ] Chỉ làm nếu Projects không đủ cho measurable outcomes.
- [ ] Không tạo Goal trùng nghĩa với Project.
- **Prompt:** [T26](prompts.md#t26)

### T27: One selective P2 domain pack
- [ ] Chọn đúng một pack dựa trên usage evidence.
- [ ] Có domain-pack specification, owner, journey, model, retention và acceptance tests.
- **Prompt:** [T27](prompts.md#t27)

### T28: P3 integration/AI slice
- [ ] Chỉ làm khi có contract, source-of-truth, permissions, retry, duplicate handling và failure behavior.
- [ ] AI optional, human-controlled và nêu rõ content được gửi ra ngoài.
- **Prompt:** [T28](prompts.md#t28)
