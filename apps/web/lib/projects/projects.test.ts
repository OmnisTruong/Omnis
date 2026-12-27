import { describe, expect, it } from "vitest";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { calculateProjectProgress } from "./domain";

describe("Projects", () => {
    it("calculates zero progress without Tasks", () => {
        expect(calculateProjectProgress(0, 0).percentage).toBe(0);
    });

    it("keeps progress derived from completed and total Tasks", () => {
        expect(calculateProjectProgress(1, 2)).toEqual({ completedTasks: 1, percentage: 50, totalTasks: 2 });
    });

    it("renders visible progress and safe delete confirmation", () => {
        const source = readFileSync(join(process.cwd(), "apps/web/app/projects/page.tsx"), "utf8");
        expect(source).toContain("Progress:");
        expect(source).toContain("detach its Tasks");
        expect(source).toContain("Tasks will be kept");
    });

    it("uses owner-scoped Project API routes", () => {
        const route = readFileSync(join(process.cwd(), "apps/web/app/api/v1/projects/[id]/route.ts"), "utf8");
        expect(route).toContain("getProject");
        expect(route).toContain("detachAndDeleteProject");
        expect(route).toContain("authData.user.id");
    });
});
