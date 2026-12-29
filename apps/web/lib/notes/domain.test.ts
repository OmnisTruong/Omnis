import { describe, expect, it } from "vitest";

import { deriveNoteTitle, normalizeNoteCreate } from "./domain";

describe("note domain", () => {
    it("prefers an explicit title", () => {
        expect(deriveNoteTitle("  Planning  ", "# Ignored")).toBe("Planning");
    });

    it("derives a title from the first Markdown heading without changing the body", () => {
        const body = "\n## Weekly plan\n\n- Keep Markdown";
        expect(deriveNoteTitle(undefined, body)).toBe("Weekly plan");
        expect(normalizeNoteCreate({ bodyMarkdown: body }).body_markdown).toBe(body);
    });

    it("falls back to the first non-empty line", () => {
        expect(deriveNoteTitle(null, "\nPlain note\nsecond line")).toBe("Plain note");
    });
});
