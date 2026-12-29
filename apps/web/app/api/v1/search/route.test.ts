import { describe, expect, it } from "vitest";

import { readFile } from "node:fs/promises";

import { join } from "node:path";

describe("GET /api/v1/search", () => {
    it("uses the unified bounded search contract", async () => {
        const source = await readFile(join(process.cwd(), "apps/web/app/api/v1/search/route.ts"), "utf8");

        expect(source).toContain("searchQuerySchema");
        expect(source).toContain("searchRecords");
        expect(source).toContain("pagination");
        expect(source).toContain("UNAUTHENTICATED");
    });
});
