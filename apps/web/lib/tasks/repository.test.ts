import { describe, expect, it } from "vitest";

import { buildTaskUpdate } from "./repository";

describe("Task repository updates", () => {
    it("sets completion time when status changes to done", () => {
        expect(buildTaskUpdate({ status: "done" }, "2026-12-30T10:00:00.000Z")).toMatchObject({
            completed_at: "2026-12-30T10:00:00.000Z",
            status: "done"
        });
    });
});
