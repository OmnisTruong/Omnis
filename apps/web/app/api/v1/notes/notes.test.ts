import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const root = join(process.cwd(), "apps/web/app/api/v1/notes");

describe("Note API routes", () => {
    it("exposes owner-scoped CRUD and link replacement routes", () => {
        const collection = readFileSync(join(root, "route.ts"), "utf8");
        const detail = readFileSync(join(root, "[id]/route.ts"), "utf8");
        const links = readFileSync(join(root, "[id]/links/route.ts"), "utf8");
        expect(collection).toContain("export async function GET");
        expect(collection).toContain("export async function POST");
        expect(detail).toContain("export async function PATCH");
        expect(detail).toContain("export async function DELETE");
        expect(links).toContain("export async function PUT");
        expect(links).toContain("replaceNoteLinks");
    });
});
