# Omnis — Product Roadmap & Delivery Map

> Ngày lập: 23/12/2026
> Nguồn: `omnis-product-blueprint-v3.0.md`, `tasks/plan.md`, `code-convention.pdf` Revision #8
> Trạng thái: Draft — chưa bắt đầu code

## 1. Mục tiêu sản phẩm

Omnis giúp một account owner thực hiện vòng lặp:

```text
capture → organize → plan → act → review
```

P0 không xây bảy hệ thống chuyên ngành. Bảy Life Areas chỉ là context/navigation dùng chung cho Task, Project, Event và Note.

## 2. Chiến lược delivery

- Kiến trúc: modular monolith.
- Web/API: Next.js.
- Database/Auth: Supabase PostgreSQL + Supabase Auth + RLS.
- Android: Expo/React Native gọi cùng API.
- Online-first; chưa xây offline write sync.
- PostgreSQL text search ở P0.
- Không thêm microservices, Redis/Kafka, search cluster, vector DB hoặc workflow engine khi chưa có giới hạn đo được.
- Mỗi task phải để lại hệ thống build được và có test/verification riêng.
- Mỗi đoạn code khó hiểu phải có comment tiếng Việt ngắn giải thích mục đích/lý do/giới hạn.

## 3. Release map

### Release 0 — Foundation

**Mục tiêu:** nền tảng secure, chạy được, có auth, profile, Life Areas, RLS và shell.

```text
T01 Bootstrap
  ├── T02 Auth/Profile/Environment
  └── T03 Database/RLS/Life Areas
        └── T04 Design system
              ├── T05 Web shell
              └── T06 Android shell
```

**Gate:** sign in được; account isolation pass; database backup/restore procedure được ghi; Web/Android shell build được.

### Release 1 — Daily Life Core / P0

**Mục tiêu:** user quản lý một ngày hoàn chỉnh mà không cần task manager bên ngoài.

```text
T07 API contracts + shared validation
  └── T08 Task domain/API
        └── T09 Quick Add
              └── T10 Inbox processing
                    └── T11 Task lists/filters
                          └── T12 Projects
                                ├── T13 Calendar/Events
                                │     └── T14 Reminders/Notifications
                                └── T15 Today
                                      └── T16 Daily/Weekly reviews
T17 Notes
  └── T18 Search
        └── T19 Life Area pages
T20 Android core flows
T21 Export/Deletion
T22 Hardening/Release gate
```

**Gate:** `capture → inbox processing → plan → execute → reminder → daily review → weekly review` pass end-to-end; không còn critical privacy/data-loss issue.

### Release 2 — Personal Records Lite / P1

Chỉ bắt đầu sau Release 1 gate:

- T23 Health Lite.
- T24 Finance Lite.
- T25 Recurring Tasks.
- T26 Lightweight Goals nếu core planning chứng minh cần.

### Release 3 — Selective Life Area Packs / P2

Chọn tối đa một pack mỗi cycle theo usage evidence:

- Learning.
- Relationships.
- Home.
- Leisure & Experiences.
- Work extensions.

### Release 4 — Integrations & assisted workflows / P3

- Một calendar integration.
- Một health provider.
- Một bank/export integration nếu đáng tin cậy.
- AI classification/summarization/drafting có human confirmation.
- OCR chỉ khi có vấn đề nhập liệu được chứng minh.

## 4. Dependency map

| ID | Task | Depends on | Size | Release |
|---|---|---|---|---|
| T01 | Bootstrap monorepo và conventions | — | M | R0 |
| T02 | Auth, profile và environments | T01 | M | R0 |
| T03 | Database foundation, RLS và Life Areas | T01, T02 | L | R0 |
| T04 | Design tokens và UI primitives | T01 | M | R0 |
| T05 | Web shell và navigation | T02, T03, T04 | M | R0 |
| T06 | Android shell | T02, T03, T04 | M | R0 |
| T07 | API contracts và shared validation | T01, T03 | M | R0/P0 |
| T08 | Task domain và API | T03, T07 | M | P0 |
| T09 | Quick Add vertical slice | T05, T06, T08 | M | P0 |
| T10 | Inbox processing | T09 | M | P0 |
| T11 | Task lists, filters và inline updates | T08, T10 | M | P0 |
| T12 | Projects và Task relationships | T08, T11 | M | P0 |
| T13 | Calendar và Events | T08, T11 | M | P0 |
| T14 | Reminders và notifications | T02, T08, T13 | L | P0 |
| T15 | Today read model | T11, T12, T13, T14 | M | P0 |
| T16 | Daily và weekly reviews | T15 | M | P0 |
| T17 | Notes và Note links | T03, T07, T05 | M | P0 |
| T18 | PostgreSQL search | T08, T12, T13, T17 | M | P0 |
| T19 | Life Area pages | T03, T11, T12, T13, T17 | M | P0 |
| T20 | Android daily flows | T09, T10, T14, T15 | L | P0 |
| T21 | Export và account deletion | T02, T03, T17 | M | P0 |
| T22 | Hardening và Release 1 gate | T01–T21 | L | P0 |
| T23 | Health Lite | T22 | L | P1 |
| T24 | Finance Lite | T22 | L | P1 |
| T25 | Recurring Tasks | T22 | M | P1 |
| T26 | Lightweight Goals | T22 | M | P1/P2 |
| T27 | One selective P2 domain pack | T22 + domain spec | L | P2 |
| T28 | P3 integration/AI slice | T22 + integration contract | L | P3 |

## 5. Gate schedule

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

## 6. Coding standards for every task

- JavaScript/TypeScript: 4 spaces, LF, double quotes, semicolon, newline cuối file.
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
