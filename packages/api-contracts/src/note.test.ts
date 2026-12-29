import { describe, expect, it } from "vitest";

import { noteCreateSchema, noteLinksSchema, noteListQuerySchema, noteUpdateSchema } from "./note";

describe("note contracts", () => {
    it("requires Markdown body for create and supports optional title", () => {
        expect(noteCreateSchema.safeParse({ bodyMarkdown: "# Heading" }).success).toBe(true);
        expect(noteCreateSchema.safeParse({ title: "Only title" }).success).toBe(false);
    });

    it("bounds Note content and link arrays", () => {
        expect(noteCreateSchema.safeParse({ bodyMarkdown: "x".repeat(50_001) }).success).toBe(false);
        expect(noteLinksSchema.safeParse({ taskIds: [], projectIds: [] }).success).toBe(true);
    });

    it("keeps list pagination bounded and updates strict", () => {
        expect(noteListQuerySchema.parse({}).pageSize).toBe(20);
        expect(noteUpdateSchema.safeParse({ unknown: true }).success).toBe(false);
    });
});
