import { describe, expect, it } from "vitest";

import { addDecimal, classifyTransactionEffect, normalizeCurrency } from "./domain";

describe("Finance domain", () => {
    it("adds decimal strings without floating-point drift", () => {
        expect(addDecimal("0.10", "0.20")).toBe("0.30");
        expect(addDecimal("999999999999.9999", "0.0001")).toBe("1000000000000.00");
    });

    it("classifies transfer without income or expense", () => {
        expect(classifyTransactionEffect({ amount: "12.50", type: "transfer" })).toEqual({
            income: "0.00",
            expense: "0.00",
            sourceDelta: "-12.50",
            destinationDelta: "12.50"
        });
    });

    it("rejects zero and normalizes currency codes", () => {
        expect(() => classifyTransactionEffect({ amount: "0", type: "expense" })).toThrow("AMOUNT_MUST_BE_POSITIVE");
        expect(normalizeCurrency(" vnd ")).toBe("VND");
    });
});
