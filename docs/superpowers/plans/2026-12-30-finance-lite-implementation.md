# Finance Lite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng Finance Lite cho account owner với account, Income/Expense/Transfer, category, monthly summary, optional budget và CSV export giữ nguyên exact decimal/currency.

**Architecture:** Giữ modular monolith hiện tại: Web UI gọi Next.js `/api/v1/finance/*`, route dùng Zod + Supabase Auth, repository/domain áp dụng owner predicate, PostgreSQL numeric và RLS defense-in-depth. Không truy cập Supabase trực tiếp từ UI và không thêm service/dependency mới nếu chưa cần.

**Tech Stack:** Next.js App Router, TypeScript, React, Zod, Vitest, Supabase PostgreSQL/Auth/RLS, existing UI primitives and shell.

**Spec:** [2026-12-30-finance-lite-domain-design.md](../specs/2026-12-30-finance-lite-domain-design.md)

## Global Constraints

- Chỉ triển khai sau khi T22 Release 1 gate được Product/Engineering ghi nhận hoàn tất hoặc có exception được phê duyệt.
- Money dùng PostgreSQL `numeric(20,4)` và TypeScript decimal string; không dùng JavaScript `number` làm nguồn tính toán.
- Currency là ISO 4217 uppercase `char(3)`; không cộng summary giữa các currency khác nhau.
- Transfer chỉ giữa hai account cùng currency, account nguồn/đích khác nhau, không tính Income/Expense.
- Mọi personal record có `owner_id`; API thêm owner server-side; RLS dùng `auth.uid() = owner_id`.
- Không cascade xóa lịch sử; account archive và transaction soft delete.
- Không thêm brokerage, investment execution, bank integration, currency conversion hoặc CSV import.
- Clients gọi application API; business rules không lặp lại trong Web/Mobile.
- TypeScript dùng 4 spaces, LF, double quotes, semicolons; function declarations có JSDoc; comment business/security bằng tiếng Việt ngắn.
- Không chạy migration Production, seed, cleanup, reset hoặc destructive SQL ngoài bước được Product/Engineering duyệt.

## Review Focus

- Decimal boundary: amount `0.10`, `0.20` và số lớn phải trả chính xác `0.30`, không scientific notation — pinned by Task 1 domain tests.
- Transfer tampering: client gửi khác owner, khác currency hoặc cùng account phải bị reject, không tạo partial row — pinned by Task 3 repository/API tests.
- Currency aggregation: monthly summary không cộng USD với VND và phải báo/giữ từng currency — pinned by Task 4 summary tests.
- CSV injection/Unicode: description bắt đầu bằng `=`, `+`, `-`, `@` và tiếng Việt phải export an toàn, không làm mất nội dung — pinned by Task 5 export tests.
- Historical integrity: archive account hoặc soft-delete transaction không làm mất lịch sử còn lại — pinned by Task 2/3 persistence tests.

---

### Task 1: Finance contracts and pure domain rules

**Files:**

- Create: `packages/api-contracts/src/finance.ts`
- Modify: `packages/api-contracts/src/index.ts`
- Create: `apps/web/lib/finance/domain.ts`
- Test: `apps/web/lib/finance/domain.test.ts`

**Interfaces:**

- Consumes: existing `apiErrorSchema`, pagination/date conventions and Vitest setup.
- Produces: `financeAccountKindSchema`, `financeTransactionTypeSchema`, `financeCurrencySchema`, `financeAmountSchema`, `financeAccountCreateSchema`, `financeCategoryCreateSchema`, `financeTransactionCreateSchema`, `financeSummaryQuerySchema`; types `FinanceAccountKind`, `FinanceTransactionType`, `FinanceCurrency`, `FinanceTransactionInput`; pure functions `addDecimal(left: string, right: string): string`, `subtractDecimal(left: string, right: string): string`, `classifyTransactionEffect(input: FinanceTransactionInput): { income: string; expense: string; sourceDelta: string; destinationDelta: string }`.

- [ ] **Step 1: Write failing tests** for decimal exactness (`0.10 + 0.20 -> 0.30`), negative/zero rejection, transfer classification, same-account rejection, and currency-code normalization.
- [ ] **Step 2: Run** `pnpm exec vitest run apps/web/lib/finance/domain.test.ts` and confirm failure because contracts/domain do not exist.
- [ ] **Step 3: Implement** schemas and pure domain functions using decimal strings and integer-scaled arithmetic or an already-installed decimal capability; do not add a dependency solely for this task.
- [ ] **Step 4: Run** the focused test and the `packages/api-contracts` typecheck; expect all domain tests and typecheck to pass.
- [ ] **Step 5: Commit** `add finance contracts and decimal domain rules`.

### Task 2: Finance schema, grants, constraints and RLS

**Files:**

- Create: `supabase/migrations/202612300011_finance_lite.sql`
- Modify: `supabase/tests/rls-and-seed.sql`
- Test: `apps/web/lib/finance/schema.test.ts`

**Interfaces:**

- Consumes: Task 1 enum/value names and owner/profile schema.
- Produces: tables `public.finance_accounts`, `public.finance_categories`, `public.finance_transactions`, `public.finance_budgets`; constraints for owner-aware references, positive amounts, currency consistency inputs, transfer shape, and unique budget key; indexes for owner/date/account/month; RLS policies named `finance_*_owner_all`.

- [ ] **Step 1: Write failing static SQL tests** asserting all four tables, `numeric(20,4)`, `char(3)`, owner-aware foreign keys, soft-delete/archive columns, transfer constraints, budget uniqueness, DML grants and RLS policies.
- [ ] **Step 2: Run** `pnpm exec vitest run apps/web/lib/finance/schema.test.ts` and confirm expected missing-schema failure.
- [ ] **Step 3: Implement** one idempotent migration. Use `on delete restrict` for historical references; do not make account deletion cascade into transactions. Keep cross-account/currency validation in repository/domain where PostgreSQL CHECK cannot safely query another row.
- [ ] **Step 4: Run** the focused schema test and existing SQL static assertions; expect all checks to pass.
- [ ] **Step 5: Commit** `add Finance Lite schema and owner RLS`.

### Task 3: Accounts, categories and transaction application API

**Files:**

- Create: `apps/web/lib/finance/repository.ts`
- Create: `apps/web/app/api/v1/finance/accounts/route.ts`
- Create: `apps/web/app/api/v1/finance/accounts/[id]/route.ts`
- Create: `apps/web/app/api/v1/finance/categories/route.ts`
- Create: `apps/web/app/api/v1/finance/categories/[id]/route.ts`
- Create: `apps/web/app/api/v1/finance/transactions/route.ts`
- Create: `apps/web/app/api/v1/finance/transactions/[id]/route.ts`
- Test: `apps/web/lib/finance/repository.test.ts`
- Test: `apps/web/app/api/v1/finance/finance-routes.test.ts`

**Interfaces:**

- Consumes: Task 1 schemas/domain functions and Task 2 tables/RLS.
- Produces: owner-scoped repository methods `listFinanceAccounts`, `insertFinanceAccount`, `updateFinanceAccount`, `listFinanceCategories`, `insertFinanceCategory`, `updateFinanceCategory`, `listFinanceTransactions`, `insertFinanceTransaction`, `updateFinanceTransaction`, `softDeleteFinanceTransaction`; route contracts using `{ data }`, pagination and structured `{ error }` responses.

- [ ] **Step 1: Write failing tests** for owner scoping, account/category CRUD, transaction create for all three types, transfer same-currency validation, cross-owner reference rejection, archive behavior, soft delete and generic public errors.
- [ ] **Step 2: Run** focused route/repository tests and confirm failure because routes/repository do not exist.
- [ ] **Step 3: Implement** route handlers following existing task/project patterns. Authenticate with `createSupabaseServerClient()`, derive owner from `getUser()`, never accept `owner_id`, validate referenced records belong to owner, and keep transaction amount as decimal string.
- [ ] **Step 4: Run** focused tests plus typecheck; expect all API tests to pass.
- [ ] **Step 5: Commit** `add Finance Lite accounts categories and transactions API`.

### Task 4: Monthly summary and optional budget API

**Files:**

- Create: `apps/web/lib/finance/summary.ts`
- Create: `apps/web/app/api/v1/finance/summary/route.ts`
- Create: `apps/web/app/api/v1/finance/budgets/route.ts`
- Create: `apps/web/app/api/v1/finance/budgets/[id]/route.ts`
- Test: `apps/web/lib/finance/summary.test.ts`
- Test: `apps/web/app/api/v1/finance/summary/summary-route.test.ts`

**Interfaces:**

- Consumes: Task 3 repository methods and Task 1 `FinanceSummary` contract.
- Produces: `buildFinanceSummary(accounts, transactions, budgets, month, currency): FinanceSummary`; `GET /api/v1/finance/summary?month=YYYY-MM&currency=XXX`; budget CRUD routes.

- [ ] **Step 1: Write failing tests** for month boundaries by `occurred_on`, income/expense/net calculation, transfer exclusion, per-account balance, budget status, and multi-currency non-aggregation.
- [ ] **Step 2: Run** focused summary tests and confirm failure.
- [ ] **Step 3: Implement** summary as a pure bounded projection over owner-scoped rows; select exactly one currency and return explicit currency context. Budget accepts expense categories only and never changes account balance.
- [ ] **Step 4: Run** focused tests, API tests and typecheck; expect all summary/budget tests to pass.
- [ ] **Step 5: Commit** `add Finance Lite monthly summary and budgets`.

### Task 5: Owner-safe CSV export

**Files:**

- Create: `apps/web/lib/finance/export.ts`
- Create: `apps/web/app/api/v1/finance/export/route.ts`
- Test: `apps/web/lib/finance/export.test.ts`
- Test: `apps/web/app/api/v1/finance/export/export-route.test.ts`

**Interfaces:**

- Consumes: Task 3 transaction/account/category repository output.
- Produces: `serializeFinanceCsv(rows: FinanceExportRow[]): string`; `GET /api/v1/finance/export?from=YYYY-MM-DD&to=YYYY-MM-DD&format=csv` with `text/csv; charset=utf-8` and deterministic columns.

- [ ] **Step 1: Write failing tests** for deterministic header/order, decimal string preservation, Unicode descriptions, commas/newlines/quotes, and formula-prefix values exported as quoted text without dropping content.
- [ ] **Step 2: Run** focused export tests and confirm failure.
- [ ] **Step 3: Implement** RFC 4180-compatible escaping, UTF-8 BOM if required by the chosen Excel compatibility policy, bounded owner-scoped query, no private-content logging, and no number conversion.
- [ ] **Step 4: Run** focused export tests and route tests; expect exact CSV snapshots to pass.
- [ ] **Step 5: Commit** `add owner-scoped Finance CSV export`.

### Task 6: Finance Web surface

**Files:**

- Modify: `apps/web/components/shell/app-shell.tsx`
- Create: `apps/web/app/finance/page.tsx`
- Create: `apps/web/components/finance/finance-account-list.tsx`
- Create: `apps/web/components/finance/finance-transaction-dialog.tsx`
- Create: `apps/web/components/finance/finance-summary.tsx`
- Test: `apps/web/app/finance/finance.test.ts`
- Test: `apps/web/components/finance/finance-transaction-dialog.test.tsx`

**Interfaces:**

- Consumes: Task 3–5 API contracts and existing `Button`, `TextField`, `LoadingState`, `EmptyState`, `ErrorState` primitives.
- Produces: `/finance` route with account list, month/currency summary, bounded transaction list, Income/Expense/Transfer dialog and CSV export action.

- [ ] **Step 1: Write failing tests** for route presence/navigation, loading/error/empty states, labeled fields, Transfer source/destination replacing category, amount/currency visibility, and accessible button names.
- [ ] **Step 2: Run** focused UI tests and confirm failure.
- [ ] **Step 3: Implement** the smallest Stitch-aligned Finance surface. Keep business validation server-side; use native semantic controls, visible labels, keyboard focus, 44px touch targets and no specialist dashboard duplication.
- [ ] **Step 4: Run** focused UI tests and typecheck; expect all UI tests to pass.
- [ ] **Step 5: Commit** `add Finance Lite web surface`.

### Task 7: Full verification and release gate

**Files:**

- Modify: `tasks/todo.md`
- Modify: `docs/superpowers/specs/2026-12-30-finance-lite-domain-design.md`
- Modify: `docs/superpowers/plans/2026-12-30-finance-lite-implementation.md`

- [ ] **Step 1: Run** `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`; all must pass.
- [ ] **Step 2: Run** browser verification on `/finance`: direct refresh, authenticated owner data, create each transaction type, transfer exclusion from summary, archive/soft-delete behavior, CSV download response, responsive layout, accessibility tree, console and failed-network checks.
- [ ] **Step 3: Run** Supabase migration status and non-destructive RLS/ownership checks in an approved environment; do not use production seed/cleanup/reset.
- [ ] **Step 4: Update** T24 status and verification evidence only after all checks pass; record any unverified mobile/device or import behavior explicitly.
- [ ] **Step 5: Commit** `verify Finance Lite release slice`.

## Execution Notes

- Do not start Task 2–7 until T22 status is explicitly accepted by Product/Engineering or an exception is recorded.
- Tasks 1 and 2 can be reviewed independently, but migration implementation consumes contract names from Task 1; land them in order.
- Tasks 3–5 are API/data layers and must land before Task 6 UI.
- No task includes CSV import; adding it requires a new approved spec and separate safety tests.
