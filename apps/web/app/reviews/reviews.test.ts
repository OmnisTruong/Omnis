import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const daily = readFileSync(join(process.cwd(), "apps/web/app/reviews/daily/page.tsx"), "utf8");
const weekly = readFileSync(join(process.cwd(), "apps/web/app/reviews/weekly/page.tsx"), "utf8");
const dailyRoute = readFileSync(join(process.cwd(), "apps/web/app/api/v1/reviews/daily/route.ts"), "utf8");

describe("review screens", () => {
    it("shows the expected guided daily and weekly sections", () => {
        expect(daily).toContain("Completed today");
        expect(daily).toContain("Reschedule candidates");
        expect(weekly).toContain("Active Projects");
        expect(weekly).toContain("Completed this week");
        expect(weekly).toContain("Activity by Life Area");
    });

    it("keeps review read routes GET-only", () => {
        expect(dailyRoute).toContain("export async function GET");
        expect(dailyRoute).not.toContain("export async function POST");
    });
});
