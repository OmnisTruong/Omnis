# Kế hoạch: Omnis Personal Life OS — Kiến trúc và triển khai P0

> Ngày lập: 23/12/2026
> **Nguồn:**
> - `D:\Download\omnis-product-blueprint-v3.0.md`, Product Blueprint & Delivery Specification v3.0, baseline 23/12/2026; đặc biệt các mục 2–5, 7–12 và 14–15.
> - Kiến trúc hệ thống đã đề xuất trong phiên làm việc hiện tại, được review lại theo blueprint.
> - `C:\Users\ADMIN\OneDrive\Documents 1\code-convention.pdf`, Revision #8, cập nhật 30/12/2025.
> **Code nền:** workspace `D:\Projects\Omnis`; không có repository/source code/manifest hiện hữu được phát hiện.

Quy ước code bổ sung từ `code-convention.pdf`:

- JavaScript/TypeScript dùng 4 spaces, LF, double quotes, semicolon và newline cuối file; JSON dùng 2 spaces.
- Dùng `const` khi có thể, `let` khi cần gán lại; cấm `var`; biến không dùng phải loại bỏ hoặc prefix `_` khi thực sự cần.
- Function/class/method declaration phải có JSDoc với mô tả, `@param` đầy đủ và `@returns` khi có return; test function được miễn JSDoc.
- Import theo nhóm builtin → external → internal → parent → sibling → index, sắp xếp alphabet, không import trùng module và không tạo circular dependency.
- Dùng camelCase cho biến/hàm, PascalCase cho class/type, UPPER_SNAKE_CASE cho constant; boolean nên có prefix `is`, `has`, `should`, `can`.
- Bắt buộc dùng braces cho mọi `if/else/for/while`, `===`/`!==`, tránh implicit coercion, ưu tiên early return và không lồng logic quá 4 levels.
- Ưu tiên `async/await`, Promise phải được return hoặc catch, reject bằng `Error`, không nuốt lỗi.
- Cảnh báo dòng dài hơn 120 ký tự; ưu tiên tách hàm thay vì tăng nesting hoặc truyền quá nhiều tham số.
- Trước commit phải pass ESLint, Prettier, không unused variables, không lỗi Promise, không security vulnerability, import đúng thứ tự và có newline cuối file.

---

Quy ước kế hoạch: ưu tiên P0, modular monolith, vertical slice, không xây hạ tầng speculative, mọi record cá nhân phải có ownership và RLS defense-in-depth.

### Quy ước chú thích code dễ hiểu

Theo yêu cầu của người dùng, code cần được chú thích bằng tiếng Việt đơn giản ở những đoạn người đọc có thể khó hiểu. Comment phải giải thích **đoạn code này dùng để làm gì và vì sao cần nó**, để người dùng có thể đọc, sửa và review dễ dàng.

- Comment ưu tiên giải thích mục đích và business rule, không lặp lại tên biến hoặc cú pháp hiển nhiên.
- Các đoạn có logic về timezone, RLS/ownership, transaction, idempotency, retry, soft delete và state transition phải có chú thích ngắn nếu code chưa tự nói rõ được.
- Mỗi comment nên trả lời một trong hai câu hỏi: “Đoạn này đang bảo vệ hoặc thực hiện điều gì?” và “Vì sao không thể viết đơn giản hơn?”.
- Dùng câu ngắn, từ ngữ phổ thông; giữ nguyên code identifier/API term bằng tiếng Anh khi cần.
- Không viết comment dài thay cho việc tách hàm hoặc đặt tên rõ nghĩa.
- Không dùng comment để che logic tạm thời, TODO không có owner hoặc workaround không ghi rõ giới hạn.
- Khi có shortcut/giới hạn kỹ thuật, comment phải nêu giới hạn và khi nào cần nâng cấp giải pháp.

Ví dụ phong cách mong muốn:

```ts
// Giữ scheduledAt tách khỏi dueAt: một thời điểm để làm việc không phải là hạn hoàn thành.
const task = await createTask(input);
```

```ts
// Khóa duy nhất giúp retry job không gửi cùng một reminder hai lần.
await insertDeliveryOnce(reminderId, occurrenceKey, channel);
```

Các comment quan trọng phải được review cùng code; không comment mọi dòng và không dùng comment thay cho test.

---
> **Trạng thái:** draft — chờ phê duyệt trước khi triển khai

Quy ước kế hoạch: ưu tiên P0, modular monolith, vertical slice, không xây hạ tầng speculative, mọi record cá nhân phải có ownership và RLS defense-in-depth.

### Quy ước chú thích code dễ hiểu

Theo yêu cầu của người dùng, code cần được chú thích bằng tiếng Việt đơn giản ở những đoạn người đọc có thể khó hiểu. Comment phải giải thích **đoạn code này dùng để làm gì và vì sao cần nó**, để người dùng có thể đọc, sửa và review dễ dàng.

- Comment ưu tiên giải thích mục đích và business rule, không lặp lại tên biến hoặc cú pháp hiển nhiên.
- Các đoạn có logic về timezone, RLS/ownership, transaction, idempotency, retry, soft delete và state transition phải có chú thích ngắn nếu code chưa tự nói rõ được.
- Mỗi comment nên trả lời một trong hai câu hỏi: “Đoạn này đang bảo vệ hoặc thực hiện điều gì?” và “Vì sao không thể viết đơn giản hơn?”.
- Dùng câu ngắn, từ ngữ phổ thông; giữ nguyên code identifier/API term bằng tiếng Anh khi cần.
- Không viết comment dài thay cho việc tách hàm hoặc đặt tên rõ nghĩa.
- Không dùng comment để che logic tạm thời, TODO không có owner hoặc workaround không ghi rõ giới hạn.
- Khi có shortcut/giới hạn kỹ thuật, comment phải nêu giới hạn và khi nào cần nâng cấp giải pháp.

Ví dụ phong cách mong muốn:

```ts
// Giữ scheduledAt tách khỏi dueAt: một thời điểm để làm việc không phải là hạn hoàn thành.
const task = await createTask(input)
```

```ts
// Khóa duy nhất giúp retry job không gửi cùng một reminder hai lần.
await insertDeliveryOnce(reminderId, occurrenceKey, channel)
```

Các comment quan trọng phải được review cùng code; không comment mọi dòng và không dùng comment thay cho test.

---

## A. Mục tiêu

Xây dựng Omnis như một Personal Life OS cho một account owner, giúp họ thực hiện vòng lặp:

```text
capture → organize → plan → act → review
```

Release P0 phải cho phép người dùng:

- Đăng nhập, cấu hình profile/timezone và dùng bảy Life Areas.
- Tạo nhanh Task, Note, Event hoặc Reminder.
- Process Inbox Task.
- Quản lý Task, Project, Event và Reminder.
- Xem Today, Calendar, Daily Review và Weekly Review.
- Lưu, tìm kiếm và liên kết Notes.
- Xem các Life Area bằng shared records.
- Dùng các daily flow chính trên Android.
- Export core records và khôi phục được hệ thống từ backup đã test.

P1/P2 chỉ được bắt đầu sau khi P0 daily loop ổn định.

---

## B. Hiện trạng (đã đối chiếu workspace)

### B.1 Đã xác minh

- Workspace hiện tại là `D:\Projects\Omnis`.
- Không phát hiện file source, manifest, README, ADR, configuration hoặc plan cũ trong workspace.
- Không phát hiện git metadata/branch/history trong workspace.
- Vì không có code hiện hữu, chưa thể xác minh conventions của framework, ORM, test runner, CI hay cấu trúc thư mục.

### B.2 Baseline được chọn từ blueprint

- Web và application API: Next.js; server-side route handlers/application services.
- Database và auth: Supabase PostgreSQL + Supabase Auth.
- Android: Expo/React Native gọi cùng application API.
- Hosting: Vercel + Supabase managed services.
- Architecture shape: modular monolith với các module Identity, Planning, Knowledge, Life Areas/domain packs, Notifications/jobs và Import/export.
- Không dùng microservices, Kubernetes, Redis/Kafka, search cluster, vector DB, workflow engine, CQRS/event sourcing hoặc offline write sync ở P0.

### B.3 Các gap/rủi ro phát hiện khi review kiến trúc trước

1. **Authorization chưa đủ nếu chỉ kiểm tra `owner_id` ở API.** Cần RLS, ownership validation cho mọi foreign key và test cross-account.
2. **Timezone là rủi ro dữ liệu.** Cần phân biệt `timestamptz` với `date`, lưu IANA timezone, test date boundary và đổi timezone.
3. **Reminder có thể gửi trùng khi retry.** Cần `notification_deliveries`, occurrence key và unique constraint.
4. **Project deletion có nguy cơ làm mất Task.** Không cascade mặc định; phải detach/delete có xác nhận.
5. **Task/Event/Reminder/Note không được gộp thành generic record.** UI và schema phải giữ khác biệt ngữ nghĩa.
6. **Inbox không phải bảng riêng.** Inbox là filtered view của `Task.status = inbox`.
7. **Today không được trở thành analytics dashboard.** Chỉ hiển thị các section hành động theo blueprint.
8. **Search P0 không cần search cluster.** PostgreSQL text search đủ cho scope ban đầu, nhưng list/search phải bounded và indexed.
9. **Background jobs phải idempotent và quan sát được.** Cần retry policy, failure visibility và job execution logs.
10. **Workspace chưa có code nên các path, ORM, validation library, CI và exact Next.js version vẫn là quyết định mở.** Không được coi chúng là đã triển khai.

---

## C. Thiết kế

### C.1 Kiến trúc đích

```text
Web Next.js ───────┐
                   ├── Application API / Use Cases
Android Expo ─────┘          │
                             ├── Identity & Settings
                             ├── Life Areas
                             ├── Capture & Inbox
                             ├── Tasks
                             ├── Projects
                             ├── Calendar & Events
                             ├── Reminders & Notifications
                             ├── Knowledge & Search
                             ├── Today & Reviews
                             └── Import/Export
                                      │
                         Supabase Auth + PostgreSQL + RLS
                                      │
                              Scheduler / Push Provider
```

Kiến trúc là modular monolith. UI không chứa business rules; clients không truy cập trực tiếp database cho domain operation. Luồng phụ thuộc:

```text
UI → API/application service → domain rule → repository/data access → PostgreSQL
```

### C.2 Cấu trúc thư mục dự kiến

Các path dưới đây là path mới, cần tạo trong quá trình triển khai:

```text
apps/
  web/                    # Next.js web + application API
  mobile/                 # Expo Android client
packages/
  domain/                 # Pure domain types/rules
  api-contracts/          # Shared request/response schemas
  ui/                     # Shared design tokens/primitives khi phù hợp
  config/                 # Shared lint/type/format configuration
supabase/
  migrations/
  seed/
docs/
  architecture/
  adr/
tasks/
```

Nếu chọn một monorepo khác, phải cập nhật plan trước khi code. Không tạo package abstraction chỉ để dự phòng; mỗi package phải có consumer thực tế.

### C.3 Module và trách nhiệm

#### Identity & Settings

- Auth session, profile, locale, timezone, week start day.
- Default reminder time, notification preferences, daily review preference.
- Export request và account deletion request.

#### Life Areas

- Seed bảy area chuẩn: Work, Learning, Health, Finance, Relationships, Home, Leisure & Experiences.
- Reorder, hide/unhide, overview.
- Không hard-delete area đang được tham chiếu.

#### Capture & Inbox

- Quick Add cho Task/Note/Event/Reminder.
- Task Quick Add mặc định `status = inbox`, `priority = normal`.
- Inbox query là Task filter, không có Inbox entity.
- Idempotency key chống repeated tap/network retry.

#### Tasks

- CRUD, status, priority, schedule, due date, filters, completion/reopen/cancel.
- `scheduled_at` và `due_at` độc lập.
- Overdue là computed condition.

#### Projects

- CRUD, status, target date, Life Area, optional Work Context.
- Task thuộc tối đa một Project ở P0.
- Progress là derived value từ completed/total tasks.
- Xóa Project phải detach hoặc delete dependent Tasks theo lựa chọn rõ ràng.

#### Calendar & Events

- Event CRUD, agenda, Web month/week, Android day/agenda.
- Calendar hiển thị Event và Task có `scheduled_at` theo chronological view.
- Overlap chỉ cảnh báo, không auto-move.

#### Reminders & Notifications

- One-time reminders, standalone hoặc link Task/Event.
- In-app và Android push.
- `notification_deliveries` bảo đảm idempotency và visibility.
- Daily review prompt mặc định 20:00 local, có thể đổi/tắt.

#### Knowledge & Search

- Markdown-compatible Notes, autosave/recovery, links tới Task/Project.
- PostgreSQL text search trên Tasks, Projects, Events, Notes.
- Kết quả mở authoritative record, không tạo record copy.

#### Today & Reviews

- Today: Quick Add, Next Up, agenda, overdue, important unscheduled, small summary.
- Daily review và weekly review là guided views/read models.
- Không tự reprioritize/reschedule.

#### Import/Export & Backup Integration

- Export core records theo account.
- Không log private content.
- Backup/restore test trước Release 1.

### C.4 Data model P0

#### `profiles`

```text
id uuid PK                      # cùng id với auth user
 display_name text
 locale text
 timezone text                  # IANA timezone
 week_start_day smallint
 default_reminder_time time
 daily_review_enabled boolean
 created_at timestamptz
 updated_at timestamptz
```

#### `life_areas`

```text
id uuid PK
owner_id uuid FK profiles
key text
name text
description text nullable
position integer
is_hidden boolean
is_active boolean
created_at timestamptz
updated_at timestamptz
```

Constraint: `unique(owner_id, key)`.

#### `tasks`

```text
id uuid PK
owner_id uuid FK profiles
title text NOT NULL
description text nullable
status enum NOT NULL                 # inbox/todo/in_progress/waiting/done/cancelled
priority enum NOT NULL DEFAULT normal # low/normal/high
life_area_id uuid nullable FK life_areas
project_id uuid nullable FK projects
scheduled_at timestamptz nullable
due_at timestamptz nullable
estimated_minutes integer nullable
completed_at timestamptz nullable
source_context jsonb nullable
created_at timestamptz
updated_at timestamptz
deleted_at timestamptz nullable
```

Required indexes include `(owner_id, status)`, `(owner_id, due_at)`, `(owner_id, scheduled_at)`, `(owner_id, life_area_id)`, `(owner_id, project_id)` và `(owner_id, priority)`.

#### `projects`

```text
id uuid PK
owner_id uuid FK profiles
name text NOT NULL
summary text nullable
life_area_id uuid NOT NULL FK life_areas
status enum NOT NULL                    # planned/active/on_hold/completed/cancelled
target_date date nullable
work_context text nullable
created_at timestamptz
updated_at timestamptz
deleted_at timestamptz nullable
```

#### `events`

```text
id uuid PK
owner_id uuid FK profiles
title text NOT NULL
start_at timestamptz NOT NULL
end_at timestamptz NOT NULL
location text nullable
description text nullable
life_area_id uuid nullable FK life_areas
created_at timestamptz
updated_at timestamptz
deleted_at timestamptz nullable
```

Constraint: `end_at > start_at`.

#### `reminders`

```text
id uuid PK
owner_id uuid FK profiles
message text NOT NULL
remind_at timestamptz NOT NULL
task_id uuid nullable FK tasks
event_id uuid nullable FK events
status enum NOT NULL
completed_at timestamptz nullable
dismissed_at timestamptz nullable
created_at timestamptz
updated_at timestamptz
```

Business rule: reminder là standalone hoặc liên kết đúng một Task hoặc một Event; mọi target phải cùng owner.

#### `notes`

```text
id uuid PK
owner_id uuid FK profiles
title text nullable
body_markdown text NOT NULL
life_area_id uuid nullable FK life_areas
created_at timestamptz
updated_at timestamptz
deleted_at timestamptz nullable
```

#### `note_links`

```text
id uuid PK
owner_id uuid FK profiles
note_id uuid FK notes
task_id uuid nullable FK tasks
project_id uuid nullable FK projects
created_at timestamptz
```

Constraint ứng dụng: mỗi link trỏ tới Task hoặc Project cùng owner.

#### `notifications` và `notification_deliveries`

`notifications` lưu in-app notification; `notification_deliveries` lưu channel, occurrence key, status, retry count, provider id và last error. Unique key cần ngăn gửi trùng theo `(reminder_id, occurrence_key, channel)`.

#### `audit_events`

Chỉ lưu các thay đổi quan trọng: complete/reopen/delete, project status, export request, deletion request và notification delivery. Không lưu private Note/Health/Finance content vào telemetry ngoài hệ thống.

### C.5 Authorization và integrity

Mọi request đi qua:

1. Authentication/session validation.
2. Input schema validation.
3. Ownership check của record đích.
4. Ownership check của mọi foreign key.
5. Domain rule/state transition.
6. Transaction nếu có nhiều record hoặc side effect.
7. PostgreSQL RLS như defense-in-depth.

Các bảng personal đều bật RLS với policy theo authenticated owner. Cross-account tests là bắt buộc.

### C.6 API contract P0

Base path: `/api/v1`.

Các nhóm endpoint:

```text
GET/PATCH /me
GET/PATCH /life-areas
POST      /capture
GET/PATCH/POST/DELETE /inbox, /tasks, /projects, /events, /reminders, /notes
GET       /calendar/agenda|month|week
GET       /today
GET       /reviews/daily|weekly
GET       /search
POST      /me/export
POST      /me/delete-request
GET       /health/live|ready
```

Mỗi mutation phải có stable error contract và optional `Idempotency-Key` cho create/delivery-sensitive operations. Không expose service role key cho Web hoặc Android.

### C.7 Time và timezone

- Instant dùng `timestamptz`.
- Date-only dùng `date`.
- User-facing calculations dùng profile IANA timezone.
- `scheduled_at` không thay đổi `due_at`.
- Đổi timezone chỉ thay đổi cách hiển thị/tính ngày theo rule đã định, không được làm thay đổi instant lưu trữ.
- Test tại midnight, DST boundary nếu timezone hỗ trợ DST và chuyển ngày theo user timezone.

### C.8 Background jobs

P0 dùng Vercel Cron hoặc Supabase pg_cron gọi server-side dispatcher; chưa thêm queue service riêng.

Jobs:

- `dispatch_due_reminders`
- `send_daily_review_prompt`
- `retry_failed_notification`
- `generate_export` nếu export không còn phù hợp với request path

Jobs phải bounded, idempotent, có retry/backoff hữu hạn và failure visibility.

### C.9 Frontend architecture

Web navigation:

```text
Today / Inbox / Tasks / Projects / Calendar / Knowledge / Areas
```

Android navigation:

```text
Today / Inbox / Calendar / More + persistent Quick Add
```

UI states bắt buộc: loading, empty, error, success. Status/priority không được truyền đạt bằng màu đơn lẻ. Web hỗ trợ keyboard shortcuts; Android ưu tiên one-handed action, bottom sheet và touch targets đạt accessibility.

---

## D. Test và kiểm tra

### D.1 Unit tests

Bắt buộc kiểm tra:

- Task state transitions: inbox → todo/in_progress/cancelled; complete/reopen.
- `completed_at` consistency.
- Overdue calculation.
- Project progress với 0, 1 và nhiều Task.
- Event validation `end_at > start_at` và overlap warning.
- Reminder target XOR rule.
- Timezone conversion và date boundary.
- Note link ownership.
- Project deletion decision logic.
- Idempotency key/occurrence key.

### D.2 Integration tests

- RLS: account A không read/write record account B.
- Foreign key cross-account rejection.
- Task không link vào Project khác owner.
- Project delete không âm thầm xóa Task.
- Multi-record operation rollback khi một bước fail.
- Repeated Quick Add không duplicate Task.
- Repeated reminder dispatch không duplicate delivery.
- Scheduled time update không sửa due date.
- Timezone change không corrupt stored instants.
- Search filter và pagination.

### D.3 E2E critical journey

```text
Sign in
→ Quick Add Task
→ Process Inbox
→ Assign Life Area/Project
→ Schedule Task
→ View Today
→ Create Event and detect overlap
→ Create Reminder
→ Complete/Reopen Task
→ Create and search Note
→ Daily Review
→ Weekly Review
→ Export core data
```

### D.4 Manual verification

#### Web

- Quick Add mở được từ mọi primary page.
- Basic Task/Note save không yêu cầu optional fields.
- Today ưu tiên action/time, không có specialist charts mặc định.
- Inline status/priority update có success/error feedback.
- Calendar phân biệt Event, scheduled Task và overdue Task.

#### Android

- Quick Add persistent và dùng được một tay.
- Today, Inbox, Calendar và Task update hoạt động.
- Push permission denied vẫn có in-app fallback.
- Touch targets và screen reader labels đạt yêu cầu.

#### Operational

- Backup restore test thành công.
- Job failure hiển thị được.
- Logs không chứa private content/secrets.
- Health endpoints phản ánh database/API readiness.

### D.5 Commands cần có sau khi khởi tạo project

Chưa thể chốt command cụ thể vì workspace chưa có manifest. Sau khi bootstrap, phải ghi rõ trong plan cập nhật:

```text
package install
lint
format check
typecheck
unit test
integration test
e2e test
build
migration validation
```

### D.6 Definition of Done

Feature chỉ done khi end-to-end flow chạy trên platform mục tiêu, server validation + ownership + RLS được test, mọi loading/empty/error/success state có xử lý, business/data-integrity tests pass, API/docs cập nhật, không còn issue critical về data loss/privacy và không bật unfinished module liên quan.

### D.7 Definition of Done cho comment/chú thích

- Các đoạn logic khó đọc hoặc có business/security implication có comment tiếng Việt ngắn, dễ hiểu.
- Comment giải thích mục đích, lý do hoặc giới hạn; không mô tả lại cú pháp hiển nhiên.
- Timezone, ownership/RLS, transaction, idempotency, retry, soft delete và state transition phải có comment khi intent không thể hiện rõ qua code/test.
- Comment không được che giấu bug, thay thế validation hoặc thay thế test.
- Comment phải được cập nhật hoặc xóa khi logic thay đổi để tránh comment sai lệch.
- Review code phải kiểm tra cả độ đúng của comment: comment sai được xem là defect vì có thể dẫn đến sửa code sai.

### D.8 Các kiểm tra bổ sung cho comment

- Reviewer đọc một flow quan trọng mà không cần suy đoán mục đích của các guard/transaction/idempotency key.
- Comment không chứa thông tin nhạy cảm, token, dữ liệu cá nhân hoặc lời hứa behavior mà code không đảm bảo.
- Comment cho workaround nêu rõ giới hạn và điều kiện cần thay thế.
- Nếu code đã tự giải thích rõ bằng tên hàm/type/guard, không thêm comment dư thừa.

### D.9 Kiểm tra theo code convention PDF

- ESLint không có lỗi.
- Prettier pass và giữ đúng 4 spaces/LF/double quotes/semicolon; JSON dùng 2 spaces.
- JSDoc đầy đủ cho function declaration, method và class; test functions được miễn.
- Import đúng nhóm/thứ tự, không duplicate import hoặc circular dependency.
- Không có `var`, unused variable, equality lỏng hoặc implicit coercion không cần thiết.
- Mọi Promise được return/await hoặc catch; rejection dùng `Error` object.
- Không có function/class/method vượt quá quy ước readability mà không có lý do rõ ràng; tránh nesting quá 4 levels và dòng dài hơn 120 ký tự.
- Security review không phát hiện `eval`, object injection, path traversal, timing-attack pattern hoặc Promise handler nuốt lỗi.
- File có newline cuối file và checklist trước commit được chạy.

---

---

## E. Quyết định và câu hỏi mở

### E.1 Quyết định đã chọn

| Quyết định | Lý do | Nguồn |
|---|---|---|
| Modular monolith cho P0 | Phù hợp single-user, giảm vận hành | Blueprint mục 9 |
| Next.js cho Web/API | Blueprint đề xuất server-side route handlers/application services | Blueprint mục 9.1 |
| Supabase Auth/PostgreSQL/RLS | Managed auth/database, ownership defense-in-depth | Blueprint mục 9.1 và 9.3 |
| Expo/React Native cho Android | Chia sẻ concepts và API, giảm duplication | Blueprint mục 2.2 và 9.1 |
| Inbox là Task filtered view | Tránh entity generic thừa | Blueprint mục 2.4, 3.2, 5.2 |
| PostgreSQL text search ở P0 | Không cần search cluster ban đầu | Blueprint mục 5.9 và 9.4 |
| Online-first | Tránh offline conflict engine khi chưa có use case | Blueprint mục 14.3 |
| Không cascade delete historical records | Bảo vệ dữ liệu cá nhân | Blueprint mục 8.2 và 8.4 |

### E.2 Câu hỏi mở và default

| # | Câu hỏi | Vì sao quan trọng | Default nếu chưa có câu trả lời | Người quyết định |
|---:|---|---|---|---|
| 1 | Dùng monorepo tool nào: pnpm workspaces, Turborepo hay Nx? | Ảnh hưởng build/cache/package boundaries | pnpm workspaces, chỉ thêm Turborepo khi build cần orchestration | Product/Engineering owner |
| 2 | ORM/query layer nào? | Ảnh hưởng migrations, type safety, transaction | Supabase client + SQL migrations; thêm ORM chỉ khi query complexity chứng minh cần | Engineering owner |
| 3 | Validation library nào? | API contract và shared schemas | Zod dùng chung Web/API/mobile | Engineering owner |
| 4 | Expo Push hay provider khác? | Push token, retry và delivery semantics | Expo Push Notifications cho P0 | Engineering owner |
| 5 | Error tracking provider? | Production diagnosis | Chọn provider managed phù hợp chính sách privacy; không gửi private content | Product/Engineering owner |
| 6 | Soft delete retention bao lâu? | Recovery và storage | Soft delete cho record quan trọng; retention cụ thể chốt trước production | Product owner |
| 7 | Chính sách xóa Project và dependent Tasks mặc định? | Tránh mất dữ liệu | Mặc định detach và giữ Task; cho phép delete qua confirm riêng | Product owner |
| 8 | Daily review tính theo timezone nào khi user đổi timezone? | Tránh gửi sai ngày/giờ | Timezone hiện tại của profile, instant lịch sử giữ nguyên | Product owner |
| 9 | Export format chính? | Interoperability và QA | JSON bundle, ZIP nếu có nhiều file | Product owner |
| 10 | Android package/release strategy? | Push và distribution | Internal/dev build trước, Play release sau P0 hardening | Product/Engineering owner |
| 11 | Web date picker có hỗ trợ timezone đầy đủ không? | Tránh nhầm scheduled/due time | Chọn thư viện có timezone-aware adapter; không tự parse date string | Engineering owner |
| 12 | Có cần audit history UI ở P0 không? | Scope và privacy | Lưu audit kỹ thuật tối thiểu, chưa expose UI lịch sử đầy đủ | Product owner |

Các câu hỏi trên không chặn việc viết plan, nhưng phải chốt trước các task tương ứng bắt đầu.

---

## F. Rủi ro

| Rủi ro | Khả năng | Tác động | Giảm thiểu |
|---|---:|---:|---|
| RLS thiếu hoặc policy sai | Trung bình | Rất cao: lộ dữ liệu | Viết RLS trước feature, cross-account integration test bắt buộc |
| Timezone/date bug | Cao | Cao: lịch và reminder sai | Dùng typed date/timestamptz, test boundary, không parse ngầm |
| Reminder duplicate/mất delivery | Trung bình | Cao | Delivery ledger, unique constraint, retry state, failure alert |
| Xóa Project làm mất Task | Trung bình | Cao | Không cascade, transaction + confirm + deletion tests |
| Generic abstraction làm mờ domain | Trung bình | Trung bình | Giữ object/schema riêng, review boundary trước code |
| Today bị nhồi specialist widgets | Trung bình | Trung bình | P0 component contract chỉ cho sections theo blueprint |
| Không bounded query | Trung bình | Trung bình | Pagination/index/load test cho list/search |
| Push provider không ổn định | Trung bình | Trung bình | In-app fallback, provider error state, retry/backoff |
| Overbuilding infrastructure | Cao | Trung bình/cao | Modular monolith, criteria bắt buộc trước khi thêm service |
| Không có source conventions | Cao | Trung bình | Bootstrap repository và ghi conventions trước implementation |
| Offline sync scope creep | Trung bình | Cao | Online-first rõ ràng, chỉ cache read |
| P1 bắt đầu quá sớm | Trung bình | Cao | Release gate P0 và full-cycle test trước P1 |

---

## G. Ngoài phạm vi

### Không làm trong P0

- Health specialist tracker.
- Finance tracker.
- Learning Courses/Study Sessions.
- Contacts/Relationships pack.
- Home asset management.
- Leisure booking/travel marketplace.
- Complex Work CRM.
- Recurring Tasks và advanced recurrence.
- Habit streaks và scoring.
- Goals nếu chưa chứng minh cần thiết.
- AI classification, decomposition, scheduling hoặc summarization.
- Calendar/bank/health integrations.
- OCR.
- Voice transcription.
- Email ingestion.
- Offline write sync/conflict resolution.
- Microservices, Kubernetes, Redis/Kafka, Elasticsearch, vector DB, workflow engine.
- Multi-tenant/team/organization permissions.
- Advanced note folders, backlinks, graph view, snapshots, citations.
- Full audit history UI.

### Đưa sang P1/P2/P3

- Health Lite và Finance Lite: P1.
- Recurring Tasks: P1.
- Learning, Relationships, Home, Leisure, Work extensions: P2 theo actual usage.
- External integrations và optional AI: P3, chỉ sau manual workflow ổn định.

---

## H. Các bước thực hiện

### Phase 0 — Bootstrap và technical decisions

1. **Khởi tạo monorepo và conventions** — M
   - Tạo Web Next.js, Mobile Expo, shared package boundaries.
   - Chốt package manager, TypeScript, lint, format, test runner.
   - Verification: install, typecheck, lint, build skeleton.

2. **Thiết lập Supabase/Auth/environments** — M
   - Dev/staging/prod configuration.
   - Auth session, env validation, secret policy.
   - Verification: sign-in flow và health check.

3. **Schema foundation và RLS test harness** — L
   - Profiles, Life Areas, enums, common timestamps, RLS policies.
   - Seed bảy Life Areas idempotent.
   - Verification: cross-account isolation test.

**Checkpoint 0:** repository build được, một account sign in được, database restore procedure được ghi và RLS isolation pass.

### Phase 1 — Design system và shell

4. **Shared design tokens và UI primitives** — M
   - Typography, spacing, color, status semantics, responsive rules.
   - Button/input/modal/sheet/list/loading/empty/error/success.
   - Verification: accessibility smoke check, keyboard/touch checks.

5. **Web shell và navigation** — M
   - Today, Inbox, Tasks, Projects, Calendar, Knowledge, Areas, Settings utility, global search.
   - Quick Add entry point từ primary pages.
   - Verification: route navigation, responsive shell, empty states.

6. **Android shell** — M
   - Today, Inbox, Calendar, More, persistent Quick Add.
   - Verification: one-handed flow, permission-safe startup, accessibility smoke check.

**Checkpoint 1:** cả hai client có shell chạy, navigation consistent, không có specialist dashboard giả.

### Phase 2 — Vertical slice Capture → Inbox → Task

7. **Task schema/domain/API** — L
   - Task CRUD, status, priority, optional Life Area/Project/date fields.
   - Server validation, ownership, idempotency.
   - Verification: unit + integration data integrity tests.

8. **Quick Add Task/Note/Event/Reminder** — L
   - Minimum forms, progressive disclosure, context preservation.
   - Verification: repeated submission, optional fields, success/error states.

9. **Inbox processing** — M
   - List Task status `inbox`, classify, promote, start, cancel, delete.
   - Verification: process journey E2E.

**Checkpoint 2:** capture → inbox processing hoạt động end-to-end trên Web; Android capture tối thiểu hoạt động.

### Phase 3 — Task planning và Projects

10. **Task lists và inline updates** — M
    - Filters, pagination, inline status/priority, scheduled/due distinction.
    - Verification: query bounds, date filter, no deadline mutation.

11. **Projects và Task relationships** — L
    - Project CRUD, Life Area inheritance default, project detail, progress.
    - Safe deletion decision.
    - Verification: ownership, progress, detach/delete, rollback tests.

**Checkpoint 3:** user có thể tổ chức Task thành Project và lập kế hoạch mà không mất dữ liệu.

### Phase 4 — Calendar và Reminders

12. **Events và calendar views** — L
    - Event CRUD, agenda, month/week Web, day/agenda Android, overlap warning.
    - Verification: `end_at > start_at`, overlap, mixed Event/Task chronological view.

13. **Reminder delivery ledger và scheduler** — L
    - Reminder CRUD, due dispatcher, in-app notification, push provider, retry/backoff.
    - Verification: timezone, idempotency, provider failure, fallback.

**Checkpoint 4:** calendar và reminder pass full test; không duplicate delivery.

### Phase 5 — Today và Reviews

14. **Today read model** — M
    - Next Up, agenda, overdue, important unscheduled, counts.
    - Verification: deterministic query fixtures, timezone day boundaries, no automatic mutation.

15. **Daily/weekly review** — M
    - Review views và explicit actions cho reschedule/next-day priority.
    - Verification: review chỉ tạo user-confirmed changes.

**Checkpoint 5:** capture → process → plan → execute → reminder → daily review → weekly review chạy đủ trên Web.

### Phase 6 — Knowledge, Search và Areas

16. **Notes và links** — L
    - Markdown-compatible editor, autosave/recovery, Task/Project links.
    - Verification: save recovery, link ownership, delete isolation.

17. **PostgreSQL search** — M
    - Search Tasks/Projects/Events/Notes, result typing, filters, pagination.
    - Verification: relevance/basic matching, filters, bounded query.

18. **Life Area pages** — M
    - Overview, open Tasks, active Projects, recent Notes, upcoming Events.
    - Chỉ render sections có dữ liệu.
    - Verification: shared-record single source, hidden area, empty state.

### Phase 7 — Android daily companion

19. **Android core flows** — L
    - Quick Add, Today, Inbox, Task updates, agenda, reminders/push.
    - Verification: Android E2E critical journey, touch target/accessibility checks.

### Phase 8 — Hardening và Release 1 gate

20. **Export và account deletion** — M
    - JSON export bundle, request/confirmation flow, destructive safeguards.
    - Verification: owner-only export, deletion behavior, audit event.

21. **Reliability/security/accessibility/performance hardening** — L
    - RLS audit, API validation, logging redaction, query pagination, error states, accessibility audit, health checks.
    - Verification: automated suite, browser/mobile manual checks, no sensitive logs.

22. **Backup/restore và production readiness** — M
    - Restore test, migration validation, monitoring/alerts, rollback procedure, full-cycle personal-use test.
    - Verification: Release 1 exit criteria trong blueprint mục 7.3, 11 và 12.4.

**Release 1 gate:** chỉ khi full cycle capture → inbox processing → plan → execute → reminder → daily review → weekly review pass và không còn critical privacy/data-loss defect.

### Phase 9 — P1/P2/P3 sau khi P0 ổn định

23. **Health Lite** — L, phụ thuộc Release 1 gate.
24. **Finance Lite** — L, phụ thuộc Release 1 gate.
25. **Recurring Tasks** — M, phụ thuộc core Task/Calendar stability.
26. **Selective P2 domain pack** — L, chỉ chọn một pack theo usage evidence và viết domain-pack specification riêng.
27. **P3 integrations/AI** — L, chỉ sau source-of-truth, duplicate handling, permissions và failure behavior được xác định.

### Parallelization

- Có thể chạy song song sau khi API contracts và design tokens đã ổn định: một phần UI primitives, API contract tests và documentation/ADR.
- Không chạy song song các thay đổi schema/RLS cùng module.
- Không bắt đầu Android domain flows trước khi Web/API vertical slice tương ứng ổn định.
- Không chạy P1/P2 song song với các blocker P0 capture, Task hoặc Today.

---

## Approval gate

Kế hoạch này là draft và chưa được phép viết code. Sau khi được phê duyệt, cần walkthrough lại các thay đổi theo từng phase, chốt các câu hỏi mở liên quan đến bootstrap và database, rồi mới bắt đầu Phase 0.
