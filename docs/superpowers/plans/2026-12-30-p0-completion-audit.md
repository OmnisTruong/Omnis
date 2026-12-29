# Kế hoạch: Hoàn tất các task P0 còn thiếu từ T01 đến T22

> Ngày lập: 30/12/2026
> **Nguồn:**
> - `tasks/roadmap.md` — dependency map và Release 0/1 gates.
> - `tasks/todo.md` — checklist và evidence hiện tại.
> - `tasks/prompts.md` — yêu cầu chi tiết T18, T19, T20, T22.
> - `CLAUDE.md` — modular monolith, owner/RLS, Production safety và verification commands.
> - `supabase/migrations/202612300011_account_lifecycle_audit.sql` và `202612300012_account_lifecycle_rpc_grants.sql` — bằng chứng T21 Production.
> **Code nền:** branch `feature/stitch-shell-implementation` (`be2dfd7`)
> **Trạng thái:** draft — chờ duyệt trước khi triển khai

## Quy ước

- Làm theo dependency order trong `tasks/roadmap.md`, không nhảy sang P1.
- Không reset, không reapply migration cũ, không chạy destructive SQL hoặc xóa dữ liệu Production nếu chưa có phê duyệt riêng.
- Supabase Auth là hệ thống auth duy nhất; mọi record cá nhân vẫn owner-scoped và có server validation + RLS.
- Không thêm search cluster, microservice, offline write sync hoặc specialist domain dashboard.
- Với code Web, đọc installed Next.js guide trước khi sửa; mọi thay đổi phải có test trước, sau đó chạy full checks.

## A. Mục tiêu

Kiểm tra và hoàn tất theo thứ tự các phần P0 chưa đạt, trước mắt là Release 1:

1. Chốt evidence còn thiếu của T01–T17/T21 thay vì coi “code complete” là “operational complete”.
2. Triển khai T18 PostgreSQL search.
3. Triển khai T19 shared Life Area pages.
4. Triển khai T20 Android daily flows.
5. Hoàn tất T22 hardening/release gate chỉ bằng evidence thực tế; không claim release-ready nếu một gate còn thiếu.

T23+ và Finance Lite không nằm trong phạm vi vì roadmap yêu cầu sau T22.

## B. Hiện trạng đã đối chiếu

### Đã có code nhưng còn evidence runtime/manual thiếu

- T01–T04: code/build/test evidence có; còn một số manual gate như auth thật, cross-account RLS runtime và axe/screen-reader audit.
- T05: Web shell đã có trên branch hiện tại; browser preview trước đó bị chặn bởi dev server/port đang dùng.
- T06: Expo config/export đã pass; chưa có emulator/device/TalkBack.
- T07–T17: checklist code đã đánh dấu x, nhưng `tasks/todo.md` ghi rõ còn Supabase runtime/RLS E2E, browser authenticated flow hoặc provider E2E tùy task.
- T21: migration `202612300011` và RPC grant hardening `202612300012` đã apply Production `rdepkqsmklpvevaeglxv`; table/RLS/policy/RPC grants đã read-only verify. Chỉ nhánh successful account deletion với disposable account chưa chạy để tránh destructive action.

### Chưa hoàn thành theo checklist

- T18: chưa có unified PostgreSQL search; `apps/web/app/search/page.tsx` hiện gọi nhiều list endpoint và lọc local, chưa có Events, record navigation, Life Area/status/date filters hoặc search pagination contract.
- T19: `apps/web/app/areas/page.tsx` hiện là static seven-area landing page; chưa đọc `life_areas`, chưa render shared records, chưa hỗ trợ hide/reorder.
- T20: `apps/mobile/App.tsx` mới có shell, Quick Add Task và Calendar fetch; Today/Inbox/Task update/Agenda/Reminder chưa nối đầy đủ, chưa có robust retry/fallback flow.
- T22: full unit suite đã pass, nhưng RLS/security/privacy audit, accessibility/performance, backup/restore, rollback, logging redaction và full personal-use cycle chưa có evidence đầy đủ.

## C. Thiết kế và thứ tự triển khai

### C.1 T18 — Search contract và database-native search

**Files dự kiến:**

- Create: `supabase/migrations/<timestamp>_search_indexes.sql` nếu cần index/search helper.
- Create/modify: `apps/web/lib/search/*` cho owner-scoped query/normalization.
- Create: `apps/web/app/api/v1/search/route.ts`.
- Modify: `apps/web/app/search/page.tsx`.
- Test: search domain, API route và UI tests.

**Thiết kế:** một endpoint bounded `GET /api/v1/search` nhận `q`, `page`, `pageSize`, `type`, `lifeAreaId`, `status`, `from`, `to`; query Tasks, Projects, Events, Notes theo owner hiện tại, trả record type, title/snippet, authoritative href/id và pagination. Ưu tiên PostgreSQL `ILIKE`/indexed columns phù hợp với schema hiện có, chỉ thêm tsvector/index khi migration và query plan chứng minh cần; không gửi private content vào telemetry.

**Done khi:** matching/filter/type/ranking cơ bản, pagination boundary, ownership isolation và authoritative navigation có test; Web search không còn gọi bốn list endpoint rồi lọc local.

### C.2 T19 — Dynamic shared Life Area pages

**Files dự kiến:**

- Create/modify: `apps/web/lib/areas/*`.
- Create/modify: `apps/web/app/api/v1/areas/*` nếu cần API read/update.
- Modify: `apps/web/app/areas/page.tsx` và route detail `apps/web/app/areas/[key]/page.tsx` hoặc tương đương theo convention hiện có.
- Test: area API/domain/UI tests.

**Thiết kế:** đọc bảy Life Areas owner-scoped từ API, hỗ trợ overview/detail, reorder và hide/unhide bằng update có validation. Detail chỉ render section có dữ liệu: open Tasks, active Projects, recent Notes, upcoming Events; record vẫn lưu một lần ở domain gốc và chỉ được linked view. Hidden area không xóa/orphan record.

**Done khi:** area filtering, hidden/reorder, empty/non-empty sections và authoritative navigation có test; static placeholder không còn là nguồn dữ liệu chính.

### C.3 T20 — Android daily flows

**Files dự kiến:**

- Modify: `apps/mobile/App.tsx`.
- Create/modify: mobile API client/types và tests nếu cần, nhưng không duplicate business rules.

**Thiết kế:** dùng cùng `/api/v1` contracts cho Quick Add, Today, Inbox, Task status/priority update, Calendar agenda và Reminder/in-app notification state. Bổ sung loading/error/retry an toàn, push permission denied fallback bằng in-app state, labels/accessibility và one-handed touch targets. Không thêm offline write sync.

**Done khi:** Android critical journey có test/source checks và Expo config/export pass; device/TalkBack manual evidence được ghi rõ nếu có thiết bị.

### C.4 T22 — Hardening và Release 1 gate

**Phạm vi sau T18–T20:**

1. Chạy full unit/lint/typecheck/build/format targeted checks.
2. RLS/security/privacy audit bằng SQL read-only và source tests, bao gồm cross-owner policy, API ownership, secret/log redaction.
3. Browser accessibility/responsive/performance checks trên các route chính; Android source/export checks và device limitations.
4. Backup/restore procedure: dùng backup/restore trên disposable/non-Production target hoặc documented Supabase mechanism; không mutate Production để thử nghiệm.
5. Rollback procedure: document migration rollback/recovery steps; không tự rollback Production.
6. Full personal-use cycle với approved test account/session: capture → inbox → plan → act → reminder → daily review → weekly review; không chạy destructive account deletion.
7. Cập nhật `tasks/todo.md` và release evidence; chỉ đánh dấu gate pass khi mọi yêu cầu có proof.

## D. Test và verification

- Mỗi task mới: test đỏ trước, implementation tối thiểu, test xanh.
- T18: API contract, query bounds, filters, result type/snippet, owner isolation, pagination và authoritative href.
- T19: owner area filtering, hidden/reorder, empty sections, no orphaning, record navigation.
- T20: Android source/component tests cho loading/error/retry, permission denied fallback, Quick Add idempotency và accessible labels; `expo config`, `expo export --platform android`.
- T22: `pnpm format:check` (ghi nhận noise nếu có), `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`; browser preview snapshot/console/network/responsive; Supabase read-only audit; backup/restore evidence; personal-use evidence.

## E. Quyết định và câu hỏi mở

| # | Câu hỏi | Ảnh hưởng | Mặc định | Người quyết định |
|---|---|---|---|---|
| 1 | Có disposable Supabase/Auth account hoặc database target để chạy full personal-use/RLS E2E không? | Quyết định có thể đóng các runtime gates hay chỉ ghi limitation | Dùng account Production hiện có cho read/write non-destructive flow; không chạy deletion | User/Product |
| 2 | Có emulator/device Android để chạy TalkBack và push-permission manual check không? | Quyết định evidence T06/T20 accessibility/device | Chạy source/export checks, ghi rõ device check chưa có | User/Product |
| 3 | Backup/restore test chạy ở target nào? | Tránh mutate hoặc khôi phục nhầm Production | Dùng disposable/non-Production target hoặc backup artifact được user chỉ định | User/Product |

## F. Rủi ro

- Production data mutation trong personal-use flow: chỉ dùng dữ liệu test được xác nhận, idempotent và không xóa; mọi destructive branch để ngoài phạm vi.
- Search local filtering hiện tại có thể hiển thị kết quả sai/thiếu: thay bằng endpoint bounded và test contract.
- Life Area static UI có thể lệch dữ liệu Supabase: dùng owner-scoped API, không seed specialist records.
- Mobile API base URL `localhost` không hoạt động trên thiết bị thật: cần cấu hình public/dev base URL an toàn trước device run, không hardcode secret.
- T22 vẫn có thể fail nếu thiếu backup artifact/device/account; khi đó báo blocker thay vì đánh dấu hoàn thành.

## G. Ngoài phạm vi

- T23 Health Lite, T24 Finance Lite, T25 Recurring Tasks, T26–T28.
- Successful account deletion trên tài khoản thật.
- Production reset, destructive cleanup, reapply migration cũ hoặc thêm authentication system.
- Offline write sync, specialist Life Area dashboards, search cluster/vector DB.

## H. Các bước thực hiện

1. Audit và cập nhật evidence/checklist T01–T17/T21; không sửa code chỉ để đổi trạng thái.
2. T18 Search: contract → API/domain → Web UI → tests → verification.
3. T19 Life Areas: data/API → overview/detail interactions → tests → verification.
4. T20 Android: shared API client/state → daily screens/actions → tests → Expo verification.
5. T22 hardening: security/RLS, accessibility/performance, backup/restore, rollback docs, personal-use cycle.
6. Cập nhật roadmap/todo/gate status và báo rõ phần pass, phần blocked, không claim release-ready nếu còn blocker.

Không commit, push hoặc deploy trong giai đoạn lập kế hoạch.
