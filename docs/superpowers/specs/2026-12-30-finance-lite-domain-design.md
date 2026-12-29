# Đặc tả domain: Finance Lite (T24)

> Ngày lập: 30/12/2026
> **Nguồn:**
> - `tasks/roadmap.md`: T24, Release 2 / P1, phụ thuộc T22.
> - `tasks/prompts.md`: T24 — Finance Lite, phạm vi và acceptance rules.
> - `tasks/todo.md`: T24 chỉ bắt đầu sau T22 và domain specification riêng.
> - `CLAUDE.md`: modular monolith, owner-scoped records, RLS defense-in-depth, API là boundary nghiệp vụ.
> **Code nền:** branch `feature/stitch-shell-implementation`; module Finance chưa tồn tại.
> **Trạng thái:** draft — chờ Product Owner duyệt.

## A. Ý định và mục tiêu

Finance Lite giúp một account owner ghi nhận tài chính cá nhân thủ công ở mức tối thiểu, hiểu số dư theo từng tài khoản và xem tổng Income/Expense theo tháng. Tính năng ưu tiên độ đúng của tiền, ownership và export hơn độ phong phú của accounting.

Mục tiêu:

- Quản lý các tài khoản `cash`, `bank`, `e-wallet`.
- Ghi nhận giao dịch thủ công `income`, `expense`, `transfer`.
- Phân loại giao dịch bằng category.
- Tính balance theo account và monthly summary.
- Cho phép đặt budget tháng tùy chọn.
- Export dữ liệu Finance của chính owner dưới dạng CSV giữ nguyên giá trị và currency.

## B. Ngoài phạm vi và anti-goals

- Không brokerage, investment execution, portfolio valuation hoặc market data.
- Không kết nối ngân hàng/e-wallet, tự động import hoặc đồng bộ giao dịch.
- Không multi-currency conversion, exchange-rate service hoặc hợp nhất số dư khác currency.
- Không recurring transactions, split transactions, attachments, reconciliation hay double-entry ledger ở phiên bản đầu.
- Không import CSV trong slice đầu; chỉ mở import sau khi có đặc tả an toàn riêng.
- Không cho phép số tiền mơ hồ hoặc dùng JavaScript `number` làm nguồn tính toán chính.

## C. Approach đã chọn

Chọn vertical slice trong modular monolith hiện tại:

```text
Finance UI → /api/v1/finance/* → Zod contract + owner auth
           → finance repository/domain → PostgreSQL numeric + RLS
```

Giữ UI gọi application API, không truy cập Supabase trực tiếp. Dùng PostgreSQL `numeric(20, 4)` cho amount và `char(3)` cho ISO currency; TypeScript truyền amount dưới dạng decimal string để không mất precision. Các phép cộng/trừ summary thực hiện bằng PostgreSQL hoặc decimal library phù hợp, không dùng floating-point arithmetic.

## D. Mô hình dữ liệu dự kiến

### D.1 `finance_accounts`

- `id uuid`.
- `owner_id uuid` → `profiles.id`, bắt buộc.
- `name text`, bắt buộc, dài 1–120.
- `kind text`: `cash | bank | e_wallet`.
- `currency char(3)`, uppercase ISO 4217 code.
- `opening_balance numeric(20,4)`, mặc định `0`.
- `is_archived boolean`, mặc định `false`.
- `created_at`, `updated_at`.

Constraint dự kiến: account name không rỗng; currency hợp lệ theo allowlist domain; `(owner_id, name)` unique ở các account chưa archive hoặc được kiểm tra ở application layer nếu PostgreSQL partial unique index cần thiết.

### D.2 `finance_categories`

- `id uuid`.
- `owner_id uuid`.
- `name text`.
- `kind text`: `income | expense`.
- `is_archived boolean`.
- timestamps.

Category chỉ áp dụng cho Income/Expense; Transfer không yêu cầu category. Category thuộc owner, không dùng category global để tránh ownership mơ hồ.

### D.3 `finance_transactions`

- `id uuid`.
- `owner_id uuid`.
- `account_id uuid`.
- `transfer_account_id uuid null`.
- `type text`: `income | expense | transfer`.
- `amount numeric(20,4)`, luôn dương.
- `currency char(3)`; phải trùng currency của account liên quan.
- `category_id uuid null`.
- `occurred_on date` — ngày nghiệp vụ, không phải instant timezone.
- `description text null`.
- `created_at`, `updated_at`.

Business rules:

| Type | Account nguồn | Account đích | Category | Ảnh hưởng summary |
|---|---|---|---|---|
| Income | account nhận | null | income hoặc null theo policy | + income, + balance |
| Expense | account chi | null | expense hoặc null theo policy | + expense, - balance |
| Transfer | account nguồn | account đích khác | null | không income/expense, - nguồn và + đích |

Transfer chỉ được giữa hai account cùng currency trong slice đầu. Không cho `account_id = transfer_account_id`, amount phải lớn hơn zero, và không cho sửa `owner_id`/currency qua PATCH.

### D.4 `finance_budgets` (optional slice)

- `id uuid`, `owner_id uuid`, `category_id uuid`, `month date` luôn là ngày đầu tháng, `amount numeric(20,4)`, `currency char(3)`, timestamps.
- Unique `(owner_id, category_id, month)`.
- Chỉ budget cho expense category.

Nếu Product muốn giảm scope, bảng này có thể được để sau transaction/summary mà không ảnh hưởng các entity bắt buộc.

## E. API contract dự kiến

- `GET /api/v1/finance/accounts` — list account của owner.
- `POST /api/v1/finance/accounts` — tạo account.
- `PATCH /api/v1/finance/accounts/[id]` — sửa tên/archive, không đổi currency khi đã có transaction.
- `GET /api/v1/finance/categories` — list category.
- `POST /api/v1/finance/categories` — tạo category.
- `PATCH /api/v1/finance/categories/[id]` — rename/archive.
- `GET /api/v1/finance/transactions?from=YYYY-MM-DD&to=YYYY-MM-DD&accountId=` — list bounded transactions.
- `POST /api/v1/finance/transactions` — tạo Income/Expense/Transfer.
- `PATCH /api/v1/finance/transactions/[id]` — sửa allowlist fields, giữ ownership.
- `DELETE /api/v1/finance/transactions/[id]` — soft delete để giữ export/history integrity.
- `GET /api/v1/finance/summary?month=YYYY-MM&currency=XXX` — monthly income, expense, net, account balances và budget status.
- `GET /api/v1/finance/export?from=&to=&format=csv` — CSV của owner hiện tại.

Mọi route phải xác thực Supabase user, thêm `owner_id` server-side, parse Zod trước khi gọi repository và trả structured errors. Query list phải bounded/paginated.

## F. CSV export integrity

CSV có UTF-8 BOM hoặc content type rõ ràng để Excel không làm hỏng Unicode; format và delimiter phải được chốt trong implementation plan. Amount xuất dưới dạng decimal string không scientific notation. Các cột tối thiểu: `id, type, amount, currency, account_id, transfer_account_id, category_id, occurred_on, description, created_at`.

Export chỉ đọc dữ liệu active của owner hiện tại; không log nội dung giao dịch. Export cùng một record phải tái tạo cùng giá trị amount/currency, không làm tròn bằng JavaScript.

## G. UI dự kiến

Thêm route `Finance` vào shell và một trang compact theo pattern Web hiện tại:

- Summary tháng ở đầu: Income, Expense, Net theo từng currency đã chọn.
- Account list với balance, loại account và currency.
- Transaction list bounded, filter month/account/type/category.
- Dialog tạo transaction; Transfer đổi form thành source/destination và ẩn category.
- Category và budget chỉ mở từ khu vực quản lý nhỏ, không tạo dashboard chuyên ngành lớn.
- Empty/error/loading states dùng primitives hiện có.

Mobile không nằm trong slice đầu trừ khi Product yêu cầu sau khi Web flow ổn định; dùng cùng API contract nếu bổ sung.

## H. Ownership, security và retention

- Mọi bảng bật RLS với policy `auth.uid() = owner_id`.
- API luôn thêm owner predicate, không tin `owner_id` từ client.
- Foreign key phải kiểm tra cùng owner cho account/category/transfer account.
- Không cascade xóa account để làm mất transaction; archive account hoặc chặn xóa khi còn lịch sử.
- Transaction delete là soft delete hoặc archive marker; summary/export bỏ bản ghi đã xóa.
- Không đưa amount/description vào log lỗi hoặc telemetry.

## I. Acceptance tests bắt buộc

- Decimal arithmetic: `0.10 + 0.20 = 0.30` và số lớn không bị floating-point drift.
- Income/Expense cập nhật balance đúng dấu.
- Transfer trừ account nguồn, cộng account đích, không tăng Income/Expense.
- Transfer khác currency hoặc cùng account bị reject.
- Monthly summary chỉ lấy `occurred_on` trong tháng, không phụ thuộc timezone của server.
- Budget chỉ áp dụng expense category và không làm thay đổi balance.
- Owner A không đọc/sửa/xóa được account, category, transaction của owner B.
- CSV export chỉ chứa owner hiện tại, giữ decimal string, currency và Unicode description.
- Archive account không xóa historical transactions.
- API validation và generic error response không lộ nội bộ/secret.

## J. Quyết định cần Product Owner chốt

| # | Câu hỏi | Default đề xuất | Tác động |
|---|---|---|---|
| 1 | Có cho phép một owner dùng nhiều currency không? | Có, nhưng summary phải chọn đúng một currency; không cộng khác currency. | Ảnh hưởng summary/UI/export. |
| 2 | Income/Expense có bắt buộc category không? | Không bắt buộc ở v1; UI khuyến khích chọn. | Giảm friction nhập liệu. |
| 3 | Có bắt buộc opening balance không? | Không; mặc định `0`. | Giữ onboarding đơn giản. |
| 4 | Có đưa budget vào slice đầu không? | Có ở schema/API nếu acceptance cần; UI tối giản. | Tăng một entity và test. |
| 5 | Có cần import CSV ngay không? | Không. Chỉ export ở T24 đầu. | Tránh duplicate/import injection và mapping mơ hồ. |
| 6 | Khi archive account còn giao dịch thì làm gì? | Cho archive, giữ lịch sử, không cho giao dịch mới. | Bảo toàn integrity. |

## K. Definition of done của domain slice

- T22 đã được product/engineering ghi nhận hoàn tất hoặc có exception được phê duyệt.
- Domain specification này được duyệt và các câu hỏi mở đã có quyết định.
- Migration, contracts, repositories, routes, UI và tests cùng owner/RLS boundary.
- Full repository checks và browser verification pass.
- Không có production migration/seed/destructive operation nào ngoài plan được duyệt.
