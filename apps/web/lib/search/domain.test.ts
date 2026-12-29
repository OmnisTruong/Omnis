import { describe, expect, it } from "vitest";

import { rankSearchResults } from "./domain";

describe("rankSearchResults", () => {
    it("ranks an exact title match before a title prefix and body-only match", () => {
        const ranked = rankSearchResults("plan", [
            { id: "body", title: "Weekly review", snippet: "Plan next week", type: "note" },
            { id: "prefix", title: "Plan a trip", snippet: "", type: "task" },
            { id: "exact", title: "Plan", snippet: "", type: "project" }
        ]);

        expect(ranked.map((result) => result.id)).toEqual(["exact", "prefix", "body"]);
    });
});
