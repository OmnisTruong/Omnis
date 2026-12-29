import { describe, expect, it } from "vitest";

import { buildFinanceSummary } from "./summary";

describe("Finance summary", () => {
    it("excludes transfers from totals but applies account balance effects", () => {
        const result = buildFinanceSummary(
            [
                { id: "a", currency: "VND", opening_balance: "100.00" },
                { id: "b", currency: "VND", opening_balance: "20.00" }
            ],
            [
                { account_id: "a", type: "income", amount: "10.00", currency: "VND", occurred_on: "2026-12-02" },
                { account_id: "a", type: "expense", amount: "3.00", currency: "VND", occurred_on: "2026-12-03" },
                { account_id: "a", transfer_account_id: "b", type: "transfer", amount: "80.00", currency: "VND", occurred_on: "2026-12-04" }
            ],
            "2026-12",
            "VND"
        );
        expect(result.income).toBe("10.00");
        expect(result.expense).toBe("3.00");
        expect(result.net).toBe("7.00");
        expect(result.accounts).toEqual([
            { accountId: "a", balance: "27.00" },
            { accountId: "b", balance: "100.00" }
        ]);
    });

    it("does not include future transactions in the selected month or balance", () => {
        const result = buildFinanceSummary(
            [{ id: "a", currency: "VND", opening_balance: "100.00" }],
            [{ account_id: "a", type: "income", amount: "10.00", currency: "VND", occurred_on: "2027-01-01" }],
            "2026-12",
            "VND"
        );
        expect(result.income).toBe("0.00");
        expect(result.accounts[0]?.balance).toBe("100.00");
    });

    it("includes prior transactions in the balance while keeping monthly totals scoped", () => {
        const result = buildFinanceSummary(
            [{ id: "a", currency: "VND", opening_balance: "100.00" }],
            [
                { account_id: "a", type: "income", amount: "20.00", currency: "VND", occurred_on: "2026-11-30" },
                { account_id: "a", type: "expense", amount: "5.00", currency: "VND", occurred_on: "2026-12-02" }
            ],
            "2026-12",
            "VND"
        );
        expect(result.income).toBe("0.00");
        expect(result.expense).toBe("5.00");
        expect(result.accounts[0]?.balance).toBe("115.00");
    });
});
