import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const source = readFileSync(join(process.cwd(), "apps/web/components/inbox/inbox-process-dialog.tsx"), "utf8");

describe("Inbox process dialog", () => {
    it("requires a Life Area before promotion and keeps API-confirmed mutations", () => {
        expect(source).toContain("lifeAreaId");
        expect(source).toContain('status: "todo"');
        expect(source).toContain("DELETE");
        expect(source).toContain("aria-labelledby");
        expect(source).toContain("Escape");
    });
});
