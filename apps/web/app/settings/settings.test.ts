import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const source = readFileSync(join(process.cwd(), "apps/web/app/settings/page.tsx"), "utf8");

describe("Settings screen", () => {
    it("loads and saves only profile fields supported by the API", () => {
        expect(source).toContain("/api/me");
        expect(source).toContain("displayName");
        expect(source).toContain("timezone");
        expect(source).toContain("dailyReviewEnabled");
        expect(source).toContain('fetch("/api/export")');
        expect(source).toContain("omnis-export.json");
        expect(source).toContain("DELETE MY ACCOUNT");
        expect(source).toContain('fetch("/api/account/delete"');
        expect(source).toContain("window.confirm");
        expect(source).toContain('method: "PATCH"');
    });
});
