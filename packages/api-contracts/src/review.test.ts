import { describe, expect, it } from "vitest";

import { reviewQuerySchema, reviewRescheduleSchema } from "./review";

describe("review contracts", () => {
    it("provides bounded query defaults", () => {
        expect(reviewQuerySchema.parse({})).toEqual({ activityLimit: 50, projectLimit: 50, taskLimit: 50 });
    });

    it("requires explicit confirmation for rescheduling", () => {
        const result = reviewRescheduleSchema.safeParse({
            taskId: "00000000-0000-1000-8000-000000000001",
            targetDate: "2026-01-02"
        });
        expect(result.success).toBe(false);
    });
});
