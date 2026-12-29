import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const source = readFileSync(join(process.cwd(), "apps/web/app/search/page.tsx"), "utf8");

describe("Search screen", () => {
    it("uses the unified owner-scoped search API and authoritative result links", () => {
        expect(source).toContain("useSearchParams");
        expect(source).toContain("/api/v1/search");
        expect(source).toContain("result.href");
        expect(source).toContain("No results");
        expect(source).not.toContain("/api/v1/tasks");
        expect(source).not.toContain("Example");
    });
});
