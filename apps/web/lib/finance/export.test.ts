import { describe, expect, it } from "vitest";

import { serializeFinanceCsv } from "./export";

describe("Finance CSV export", () => {
    it("preserves decimal, Unicode and formula-like text", () => {
        const csv = serializeFinanceCsv([{ id: "1", type: "expense", amount: "0.10", currency: "VND", description: "=SUM(A1) — cà phê" }]);
        expect(csv).toContain("\"0.10\"");
        expect(csv).toContain("=SUM(A1) — cà phê");
        expect(csv.startsWith("﻿id,type")).toBe(true);
    });
});
