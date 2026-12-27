import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("Task management screen", () => {
    const source = readFileSync(join(process.cwd(), "apps/web/app/tasks/page.tsx"), "utf8");

    it("uses bounded page size and exposes filters", () => {
        expect(source).toContain("const PAGE_SIZE = 20");
        expect(source).toContain('params.set("status", status)');
        expect(source).toContain('params.set("priority", priority)');
        expect(source).toContain('params.set("search", search.trim())');
    });

    it("keeps planned time and due date visually distinct", () => {
        expect(source).toContain("Planned:");
        expect(source).toContain("Due:");
        expect(source).toContain("scheduled_at");
        expect(source).toContain("due_at");
    });

    it("supports inline status and priority updates", () => {
        expect(source).toContain("/api/v1/tasks/${id}");
        expect(source).toContain("status: string");
        expect(source).toContain("priority?: string");
        expect(source).toContain("method: \"PATCH\"");
    });

    it("has pagination controls and accessible task selects", () => {
        expect(source).toContain("Previous");
        expect(source).toContain("Next");
        expect(source).toContain("Status for");
        expect(source).toContain("Priority for");
    });
});
