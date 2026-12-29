import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const migration = readFileSync(join(process.cwd(), "supabase/migrations/202612300013_finance_lite.sql"), "utf8");

describe("Finance Lite schema", () => {
    it("defines owner-scoped tables with exact money and RLS", () => {
        for (const table of ["finance_accounts", "finance_categories", "finance_transactions", "finance_budgets"]) {
            expect(migration).toContain(`create table public.${table}`);
            expect(migration).toContain(`alter table public.${table} enable row level security`);
            expect(migration).toContain(`${table}_owner_all`);
        }
        expect(migration).toContain("numeric(20,4)");
        expect(migration).toContain("currency char(3)");
        expect(migration).toContain("finance_transactions_transfer_shape_check");
        expect(migration).toContain("finance_budgets_owner_category_month_unique");
    });
});
