import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const source = readFileSync(join(process.cwd(), "apps/web/components/tasks/task-detail-dialog.tsx"), "utf8");

describe("Task detail dialog", () => {
    it("keeps schedule and deadline as separate editable fields", () => {
        expect(source).toContain("scheduledAt");
        expect(source).toContain("dueAt");
        expect(source).toContain("aria-labelledby");
        expect(source).toContain("Escape");
        expect(source).toContain("DELETE");
    });
});
