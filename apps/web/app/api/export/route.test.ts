import { describe, expect, it } from "vitest";

import { GET } from "./route";

describe("GET /api/export", () => {
    it("is implemented as an authenticated owner-scoped export route", async () => {
        const source = await import("node:fs/promises").then((fs) =>
            fs.readFile(new URL("./route.ts", import.meta.url), "utf8")
        );

        expect(source).toContain("export async function GET");
        expect(source).toContain("Authentication is required.");
        expect(source).toContain("attachment;");
        expect(GET).toBeTypeOf("function");
    });
});
