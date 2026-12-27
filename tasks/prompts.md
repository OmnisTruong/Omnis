# Omnis — Task Prompts

> Dùng mỗi section như một prompt độc lập cho agent/developer.
> Trước khi làm: đọc `tasks/plan.md`, `tasks/roadmap.md`, `tasks/todo.md` và blueprint `omnis-product-blueprint-v3.0.md`.
> Không commit/push/deploy nếu chưa được yêu cầu. Không tự mở rộng scope.

## Prompt chung bắt buộc

Áp dụng cho mọi task:

- Giữ modular monolith và các boundary trong plan.
- Không thêm infrastructure/speculative abstraction ngoài task.
- Dùng 4 spaces, LF, double quotes, semicolon, newline cuối file; JSON dùng 2 spaces.
- Cấm `var`; dùng `const` khi có thể; dùng `===`/`!==`; bắt buộc braces; ưu tiên early return; tránh nesting quá 4 levels.
- Function/class/method declaration phải có JSDoc đầy đủ; test functions được miễn.
- Import theo builtin → external → internal → parent → sibling → index; alphabetize; không duplicate/circular import.
- Promise phải await/return/catch; reject bằng `Error`.
- Comment tiếng Việt ngắn, dễ hiểu cho logic business/security/timezone/transaction/idempotency/retry/state transition; comment giải thích dùng để làm gì và vì sao cần, không lặp lại cú pháp hiển nhiên.
- Mọi mutation phải validate input, authenticate, authorize owner và kiểm tra ownership của foreign keys.
- Mọi list/search phải bounded hoặc paginated.
- Tạo loading, empty, error và success states khi task có UI.
- Viết test cho happy path, invalid input, authorization/data-integrity và retry/edge path phù hợp.
- Khi task phát hiện mâu thuẫn với plan hoặc cần file/dependency mới ngoài scope: dừng, ghi rõ vấn đề và hỏi trước; không tự đoán.

---

<a id="t01"></a>
## T01 — Bootstrap monorepo và conventions

Bạn là implementation engineer. Khởi tạo nền tảng Omnis theo blueprint và `tasks/plan.md`.

**Phạm vi:** tạo monorepo với `apps/web`, `apps/mobile`, các package dùng chung tối thiểu; chốt package manager, TypeScript, ESLint, Prettier, test runner, env convention và developer README. Không implement business feature.

**Kết quả bắt buộc:**
- Web Next.js chạy được.
- Mobile Expo shell chạy được.
- Workspace install/typecheck/lint/format/build skeleton pass.
- Ghi rõ command trong README.
- Ghi code convention và quy tắc comment dễ hiểu.

**Kiểm tra:** chạy install, lint, format check, typecheck và build; kiểm tra newline/import/4-space/double-quote/semicolon. Không thêm dependency không cần thiết.

---

<a id="t02"></a>
## T02 — Auth, profile và environments

Implement authentication và personal profile cho một account owner bằng Supabase Auth.

**Phạm vi:** sign in/out, session handling, profile fields display name/locale/timezone/week start/default reminder/daily review, env validation, dev/staging/prod config shape. Service role key chỉ server-side.

**Kết quả bắt buộc:**
- User sign in/out được và session expiry được xử lý.
- Profile tạo/cập nhật được với server validation.
- IANA timezone được lưu hợp lệ.
- API không trả secrets và không log sensitive values.
- Có health/readiness check cơ bản.

**Kiểm tra:** auth integration tests, invalid timezone/input tests, unauthenticated API tests, secret scan và manual sign-in flow.

---

<a id="t03"></a>
## T03 — Database foundation, RLS và Life Areas

Thiết kế và triển khai migration foundation cho profiles và bảy Life Areas.

**Phạm vi:** migrations, enums/common constraints cần thiết, RLS policies, idempotent seed bảy area chuẩn, reorder/hide/unhide nhưng không hard-delete referenced area.

**Kết quả bắt buộc:**
- Mọi personal row có owner relationship phù hợp.
- Account A không đọc/ghi được dữ liệu account B.
- Seed chạy lặp không duplicate.
- Life Area hidden/deactivated không orphan record.

**Kiểm tra:** migration from empty database, seed twice, RLS cross-account tests, FK ownership tests. Comment rõ lý do của policy/constraint khó hiểu.

---

<a id="t04"></a>
## T04 — Design tokens và UI primitives

Xây design foundation dùng chung cho Omnis Web và khả năng tái sử dụng phù hợp cho Mobile.

**Phạm vi:** typography, spacing, color, status semantics, Button, Input, Modal/Sheet, List, Loading, Empty, Error, Success. Không xây domain screen.

**Kết quả bắt buộc:**
- Primitive có API nhỏ, rõ và accessible.
- Status không chỉ dùng màu; có text/icon/aria label.
- Keyboard focus và touch target cơ bản đạt WCAG.
- Loading/empty/error/success states có pattern thống nhất.

**Kiểm tra:** component smoke tests, keyboard navigation, screen-reader label check, lint/typecheck/build.

---

<a id="t05"></a>
## T05 — Web shell và navigation

Xây Web application shell theo IA blueprint.

**Phạm vi:** routes Today, Inbox, Tasks, Projects, Calendar, Knowledge, Areas, Settings utility, global search entry và Quick Add entry từ primary pages. Chưa implement data feature đầy đủ.

**Kết quả bắt buộc:**
- Navigation nhỏ, rõ, responsive.
- Today là default landing page.
- Quick Add luôn truy cập được.
- Mỗi route có loading/empty/error placeholder đúng chuẩn.
- Không tạo specialist dashboard rỗng cho bảy area.

**Kiểm tra:** route smoke tests, responsive desktop/mobile viewport, keyboard navigation, direct URL/refresh handling.

---

<a id="t06"></a>
## T06 — Android shell

Xây Expo Android shell cho daily companion.

**Phạm vi:** Today, Inbox, Calendar, More và persistent Quick Add. Chưa implement đầy đủ domain logic.

**Kết quả bắt buộc:**
- Navigation one-handed và touch targets phù hợp.
- Permission-denied startup không crash.
- Quick Add entry persistent.
- Shared terminology với Web.

**Kiểm tra:** Android build, navigation smoke test, accessibility labels, permission denied/manual device check.

---

<a id="t07"></a>
## T07 — API contracts và shared validation

Thiết lập contract nền cho `/api/v1`.

**Phạm vi:** request/response schemas, stable error shape, pagination, date/time serialization, Idempotency-Key convention, request correlation id và shared client types.

**Kết quả bắt buộc:**
- Invalid payload trả lỗi có code/message/field details ổn định.
- Pagination có limit tối đa.
- Date-only không bị serialize thành timestamp giả.
- Idempotency semantics được ghi rõ.

**Kiểm tra:** contract tests, invalid payload tests, serialization tests, generated/type-safe client check nếu dùng.

---

<a id="t08"></a>
## T08 — Task domain và API

Implement Task vertical domain/API theo blueprint.

**Phạm vi:** migration/model, status enum, priority enum, CRUD, ownership, filters nền, scheduled_at/due_at, complete/reopen/cancel, completed_at invariant, idempotent create.

**Kết quả bắt buộc:**
- Quick Add Task mặc định `inbox` và `normal`.
- `scheduled_at` không thay đổi `due_at`.
- `done` có completed_at; reopen cập nhật đúng.
- Overdue là computed condition.
- Cross-account project/area reference bị từ chối.

**Kiểm tra:** unit state-transition tests, API integration tests, RLS tests, duplicate create test, timezone/date tests.

---

<a id="t09"></a>
## T09 — Quick Add vertical slice

Implement Quick Add cho Task, Note, Event và Reminder với minimum fields.

**Phạm vi:** Web UI, Android entry integration, `/capture` contract/application services. Advanced fields collapsed; context từ Project/Life Area được giữ.

**Kết quả bắt buộc:**
- Task chỉ cần title.
- Note cần title hoặc body.
- Event cần title + start date/time.
- Reminder cần message + reminder time.
- Optional fields không block save.
- Retry/repeated tap không duplicate.

**Kiểm tra:** Web/Android smoke flow, idempotency test, validation/error/success states, context preservation test.

---

<a id="t10"></a>
## T10 — Inbox processing

Implement Inbox là Task view với `status = inbox`.

**Phạm vi:** list, open/edit, classify Life Area/Project/priority/date, promote todo/in_progress, cancel/delete. Không tạo Inbox table/entity.

**Kết quả bắt buộc:**
- Chỉ Task inbox xuất hiện.
- Process từng Task không làm mất creation/source context.
- Có clear success/error feedback.
- Delete/cancel có confirmation hoặc undo phù hợp.

**Kiểm tra:** Inbox E2E, status transition tests, optional-field processing, authorization tests.

---

<a id="t11"></a>
## T11 — Task lists, filters và inline updates

Implement Task management screens và queries.

**Phạm vi:** open/all/completed lists, search, status/priority/Life Area/Project/date filters, pagination, inline status/priority updates.

**Kết quả bắt buộc:**
- Query bounded/paginated.
- Inline update không cần full detail form.
- Planned time và due date hiển thị khác nhau rõ ràng.
- Không tự đổi priority/deadline.

**Kiểm tra:** filter combination tests, pagination boundary, query/index check, inline update E2E, schedule/deadline regression test.

---

<a id="t12"></a>
## T12 — Projects và Task relationships

Implement lightweight Projects.

**Phạm vi:** Project CRUD, status planned/active/on_hold/completed/cancelled, summary, Life Area, target date, Work Context, Task relationship, inherited Life Area default, visible progress.

**Kết quả bắt buộc:**
- Task thuộc tối đa một Project ở P0.
- Project/Task cùng owner.
- Progress formula visible và derived từ completed/total.
- Delete Project mặc định detach/giữ Task; delete dependent Task chỉ sau confirm rõ.
- Multi-record changes transactional.

**Kiểm tra:** ownership/FK tests, progress edge cases, delete behavior, rollback test, Project detail E2E.

---

<a id="t13"></a>
## T13 — Calendar và Events

Implement Events và calendar views.

**Phạm vi:** Event CRUD, start/end/location/description/Life Area, Web Agenda/Month/Week, Android Agenda/Day, mixed Event + scheduled Task timeline, overlap warning.

**Kết quả bắt buộc:**
- `end_at > start_at` ở server và database validation phù hợp.
- Event overlap chỉ cảnh báo.
- Task không bị convert thành Event.
- Overdue Task hiển thị tách khỏi appointments.

**Kiểm tra:** date/time validation, overlap fixtures, mixed chronological view, timezone rendering, Web/Android smoke tests.

---

<a id="t14"></a>
## T14 — Reminders và notifications

Implement one-time Reminder và delivery pipeline.

**Phạm vi:** standalone/Task/Event reminder, timezone-aware scheduler, in-app notification, Expo push, delivery ledger, occurrence key, retry/backoff, snooze/reschedule khi client hỗ trợ, daily review prompt.

**Kết quả bắt buộc:**
- Reminder link đúng tối đa một target cùng owner.
- Retry không gửi duplicate.
- Provider failure có trạng thái và retry hữu hạn.
- Push denied có in-app fallback.
- Daily review mặc định 20:00 local và user có thể đổi/tắt.

**Kiểm tra:** idempotency/concurrency tests, timezone tests, provider failure tests, scheduler integration test, delivery audit.

---

<a id="t15"></a>
## T15 — Today read model

Implement Today action-oriented read model.

**Phạm vi:** Quick Add, Next Up, today's agenda, overdue, important unscheduled, Inbox count, active Project count. Không thêm specialist metrics mặc định.

**Kết quả bắt buộc:**
- Query dùng profile timezone.
- Next Up chọn Event hoặc scheduled Task phù hợp.
- Overdue chỉ open Task quá due_at.
- Important unscheduled chỉ high-priority open Task chưa scheduled.
- Today không mutation ngầm.

**Kiểm tra:** deterministic fixture tests, midnight/timezone boundaries, query bounds, Today E2E.

---

<a id="t16"></a>
## T16 — Daily và weekly reviews

Implement guided daily/weekly review.

**Phạm vi:** daily completed/open/overdue/reschedule candidates; weekly active projects, overdue/unscheduled, completed week, activity by Life Area, explicit actions cho ngày mai/reschedule.

**Kết quả bắt buộc:**
- Review sinh từ existing records.
- Không auto-reschedule, reprioritize hoặc create follow-up.
- User phải confirm thay đổi.
- Date range theo profile timezone/week-start.

**Kiểm tra:** range tests, confirmation E2E, no-implicit-mutation tests, empty states.

---

<a id="t17"></a>
## T17 — Notes và Note links

Implement Knowledge Lite.

**Phạm vi:** Note CRUD, Markdown-compatible editor, title/body, Life Area, autosave hoặc clear save/recovery state, links tới nhiều Task/Project cùng owner.

**Kết quả bắt buộc:**
- Tạo Note bằng title hoặc first-line heading.
- Không copy Note content sang linked record.
- Link cross-account bị từ chối.
- Accidental navigation có recovery hoặc trạng thái save rõ.

**Kiểm tra:** editor save/recovery, Markdown content, link ownership, deletion isolation, search fixture preparation.

---

<a id="t18"></a>
## T18 — PostgreSQL search

Implement database-native search.

**Phạm vi:** Tasks, Projects, Events, Notes; record type, title/snippet, Life Area/status/date filters, pagination. Không Elasticsearch/vector DB.

**Kết quả bắt buộc:**
- Search result mở authoritative record.
- Owner isolation được giữ.
- Search query bounded và có index strategy.
- Không gửi private content sang telemetry.

**Kiểm tra:** matching/filter/ranking tests, pagination, query plan/index check, cross-account search test.

---

<a id="t19"></a>
## T19 — Life Area pages

Implement shared-record Life Area pages.

**Phạm vi:** editable overview, open Tasks, active Projects, recent Notes, upcoming Events. Reorder/hide area; chỉ render section có meaningful data.

**Kết quả bắt buộc:**
- Record được lưu một lần và chỉ linked view.
- Task/Project/Event/Note lọc đúng area.
- Hidden area không orphan record.
- Empty state có next action phù hợp.

**Kiểm tra:** area filtering, hidden/reorder, empty/non-empty sections, authoritative record navigation.

---

<a id="t20"></a>
## T20 — Android daily flows

Hoàn thiện daily companion Android sau khi API/Web flows ổn định.

**Phạm vi:** Quick Add, Today, Inbox, Task updates, agenda, reminders/push, in-app fallback.

**Kết quả bắt buộc:**
- User làm được daily core flow trên Android.
- UI one-handed và touch targets accessible.
- Behavior/terminology giống Web dù layout khác.
- Network error có feedback và retry an toàn.

**Kiểm tra:** Android E2E critical journey, push permission denied, offline read/cache nếu đã được chọn, accessibility/manual device check.

---

<a id="t21"></a>
## T21 — Export và account deletion

Implement personal data export và deletion request.

**Phạm vi:** owner-only JSON bundle cho core records, confirmation/destructive safeguards, session revocation/deletion semantics, minimal audit.

**Kết quả bắt buộc:**
- Export chỉ chứa dữ liệu account hiện tại.
- Không export secrets/tokens.
- Deletion không chạy nhầm từ một tap.
- Retention/soft-delete behavior được ghi rõ.

**Kiểm tra:** owner isolation, export completeness, deletion confirmation, session revocation, no-sensitive-log test.

---

<a id="t22"></a>
## T22 — Hardening và Release 1 gate

Đánh giá và harden toàn bộ P0, không thêm feature mới.

**Phạm vi:** full tests, RLS/security/privacy review, accessibility, performance, logging redaction, health checks, backup/restore, migration validation, rollback procedure, full personal-use cycle.

**Kết quả bắt buộc:**
- Unit/integration/E2E pass.
- Không có critical data-loss/privacy issue.
- List/search bounded; API errors rõ.
- Backup restore thực tế pass.
- Release checklist và known limitations được ghi.

**Kiểm tra:** chạy toàn bộ commands trong README; browser/mobile manual verification; ghi test counts, failures và unresolved risks. Không claim release-ready nếu gate fail.

---

<a id="t23"></a>
## T23 — Health Lite

Chỉ triển khai sau T22 và sau khi viết domain-pack specification riêng.

**Phạm vi:** body measurements, optional height/BMI, units/timestamps, workout records, one selected provider nếu có, basic time-series charts/date filters. Không chẩn đoán, nutrition engine hay AI health interpretation.

**Kết quả bắt buộc:** source/sync timestamps cho imported data; record ownership; đơn vị rõ; privacy không gửi health content telemetry.

**Kiểm tra:** unit/integration/ownership/import tests, chart accessibility, source/sync failure behavior.

---

<a id="t24"></a>
## T24 — Finance Lite

Chỉ triển khai sau T22 và domain specification riêng.

**Phạm vi:** cash/bank/e-wallet accounts, manual Income/Expense/Transfer, categories, monthly summary, optional budget, CSV export.

**Kết quả bắt buộc:**
- Money dùng exact decimal và currency rõ.
- Transfer không tính Income/Expense.
- Không xây brokerage/investment execution.
- Export giữ integrity.

**Kiểm tra:** decimal arithmetic, transfer classification, balance/summary, ownership, CSV export/import safety nếu import được duyệt.

---

<a id="t25"></a>
## T25 — Recurring Tasks

Chỉ triển khai sau core Task/Calendar ổn định và có acceptance criteria riêng.

**Phạm vi:** daily, selected weekdays, weekly, monthly; mỗi occurrence độc lập; edit one occurrence không rewrite unexpected toàn series.

**Kết quả bắt buộc:** timezone/DST behavior được định nghĩa; duplicate occurrence không xảy ra; cancel/edit semantics rõ.

**Kiểm tra:** recurrence boundary, timezone/DST, occurrence idempotency, independent completion, edit-one behavior.

---

<a id="t26"></a>
## T26 — Lightweight Goals

Chỉ làm nếu usage evidence chứng minh Project không đủ cho measurable outcome.

**Phạm vi:** model nhỏ, link rõ với planning; không streak pressure/composite score; không tạo Goal và Project trùng cùng outcome.

**Kết quả bắt buộc:** problem statement, scope, owner, data model và acceptance tests được duyệt trước code.

**Kiểm tra:** goal/project distinction, ownership, review integration, no automatic scoring.

---

<a id="t27"></a>
## T27 — One selective P2 domain pack

Chọn đúng một trong Learning, Relationships, Home, Leisure hoặc Work extension dựa trên usage evidence.

**Phạm vi:** viết/duyệt domain specification trước; minimum entities, primary journey, retention/deletion, imports, acceptance tests; tích hợp shared Task/Note/Reminder thay vì duplicate systems.

**Kết quả bắt buộc:** đáp ứng cả năm domain-pack acceptance rules trong blueprint.

**Kiểm tra:** end-to-end domain workflow, ownership, retention/deletion, integration with Life Area and core records.

---

<a id="t28"></a>
## T28 — P3 integration/AI slice

Chỉ làm khi có external contract và manual workflow đã ổn định.

**Phạm vi:** chọn đúng một integration hoặc AI capability; xác định source of truth, mapping, auth, permissions, timeout, retry, idempotency, duplicate handling, failure behavior và human confirmation.

**Kết quả bắt buộc:** AI optional; user biết nội dung nào được gửi provider; integration không tự sửa priority/deadline/history.

**Kiểm tra:** mocked provider contract tests, timeout/retry/idempotency, permission denial, partial failure, audit và privacy review.
