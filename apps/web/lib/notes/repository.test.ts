import { describe, expect, it } from "vitest";

import { deriveNoteTitle } from "./domain";

describe("note repository boundaries", () => {
    it("keeps content authoritative on the Note", () => {
        const body = "# Project brief\n\nDo not copy this into a Task.";
        expect(deriveNoteTitle(undefined, body)).toBe("Project brief");
        expect(body).toContain("Do not copy this into a Task.");
    });
});
