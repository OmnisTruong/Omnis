import { describe, expect, it } from "vitest";

import { readFile } from "node:fs/promises";
import { join } from "node:path";

describe("Life Areas screen", () => {
    it("loads shared area data and links records to authoritative screens", async () => {
        const source = await readFile(join(process.cwd(), "apps/web/app/areas/page.tsx"), "utf8");

        expect(source).toContain("/api/v1/areas");
        expect(source).toContain("openTasks");
        expect(source).toContain("activeProjects");
        expect(source).toContain("recentNotes");
        expect(source).toContain("upcomingEvents");
        expect(source).toContain("/tasks");
        expect(source).toContain("/projects");
        expect(source).toContain("/knowledge");
        expect(source).toContain("/calendar");
    });
});
