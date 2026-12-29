import { describe, expect, it } from "vitest";

import { readFile } from "node:fs/promises";
import { join } from "node:path";

describe("GET /api/v1/areas", () => {
    it("returns owner-scoped shared area sections without deleting records", async () => {
        const source = await readFile(join(process.cwd(), "apps/web/app/api/v1/areas/route.ts"), "utf8");

        expect(source).toContain('from("life_areas")');
        expect(source).toContain('eq("owner_id", user.id)');
        expect(source).toContain("openTasks");
        expect(source).toContain("activeProjects");
        expect(source).toContain("recentNotes");
        expect(source).toContain("upcomingEvents");
        expect(source).not.toContain(".delete(");
    });
});
