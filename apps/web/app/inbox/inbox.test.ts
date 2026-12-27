import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("Inbox processing view", () => {
    it("uses the Task status view endpoint, not a separate Inbox entity", () => {
        const source = readFileSync(join(process.cwd(), "apps/web/app/inbox/page.tsx"), "utf8");

        expect(source).toContain("/api/v1/inbox");
        expect(source).not.toContain("/api/inbox-records");
    });

    it("exposes all required processing actions", () => {
        const source = readFileSync(join(process.cwd(), "apps/web/app/inbox/page.tsx"), "utf8");

        expect(source).toContain("Promote");
        expect(source).toContain("Start");
        expect(source).toContain("Cancel");
        expect(source).toContain("Delete");
        expect(source).toContain("source_context");
    });

    it("provides loading, empty, error and success feedback", () => {
        const source = readFileSync(join(process.cwd(), "apps/web/app/inbox/page.tsx"), "utf8");

        expect(source).toContain("LoadingState");
        expect(source).toContain("ErrorState");
        expect(source).toContain("EmptyState");
        expect(source).toContain("aria-live");
    });
});
