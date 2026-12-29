import { describe, expect, it, vi } from "vitest";

import { insertFinanceTransaction } from "./repository";

const from = vi.fn();
const auth = { getUser: vi.fn() };
vi.mock("../supabase/server", () => ({
    createSupabaseServerClient: vi.fn(async () => ({ from, auth }))
}));

describe("Finance repository ownership validation", () => {
    it("rejects a transfer when the destination account is not owned by the caller", async () => {
        from.mockReturnValue({
            select: () => ({
                eq: () => ({
                    in: vi.fn().mockResolvedValue({ data: [{ id: "source", currency: "VND", is_archived: false }], error: null })
                })
            })
        });

        await expect(insertFinanceTransaction("owner-a", {
            accountId: "source",
            transferAccountId: "other-owner-account",
            type: "transfer",
            amount: "10.00",
            currency: "VND",
            occurredOn: "2026-12-30"
        })).rejects.toThrow("OWNERSHIP_REFERENCE_INVALID");
    });
});
