import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const source = readFileSync(join(process.cwd(), "apps/web/app/page.tsx"), "utf8");
const route = readFileSync(join(process.cwd(), "apps/web/app/api/v1/today/route.ts"), "utf8");

describe("Today screen", () => {
    it("renders the Stitch control-room hierarchy without invented habits data", () => {
        expect(source).toContain("Next Up");
        expect(source).toContain("Today's agenda");
        expect(source).toContain("Overdue");
        expect(source).toContain("Important unscheduled");
        expect(source).toContain('href="/inbox"');
        expect(source).toContain('href="/projects"');
        expect(source).not.toContain("habits");
        expect(source).not.toContain("goals");
        expect(source).toContain("/api/v1/today");
    });

    it("exposes read-only GET and does not add mutation handlers", () => {
        expect(route).toContain("export async function GET");
        expect(route).not.toContain("export async function POST");
        expect(route).not.toContain("export async function PATCH");
    });
});
