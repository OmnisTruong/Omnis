import { describe, expect, it } from "vitest";

import { searchQuerySchema } from "./search";

describe("searchQuerySchema", () => {
    it("defaults to a bounded first page", () => {
        expect(searchQuerySchema.parse({ q: "plan" })).toEqual({ q: "plan", page: 1, pageSize: 20 });
    });

    it("rejects unbounded queries and invalid filters", () => {
        expect(searchQuerySchema.safeParse({ q: "plan", pageSize: 101 }).success).toBe(false);
        expect(searchQuerySchema.safeParse({ q: "plan", type: "Unknown" }).success).toBe(false);
    });
});
