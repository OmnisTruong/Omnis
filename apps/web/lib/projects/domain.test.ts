import { describe, expect, it } from "vitest";

import { calculateProjectProgress } from "./domain";

describe("Project progress", () => {
    it("returns zero for a project without tasks", () => {
        expect(calculateProjectProgress(0, 0)).toEqual({ completedTasks: 0, percentage: 0, totalTasks: 0 });
    });

    it("calculates a rounded completed percentage", () => {
        expect(calculateProjectProgress(2, 3)).toEqual({ completedTasks: 2, percentage: 67, totalTasks: 3 });
    });

    it("clamps invalid completed counts to the task total", () => {
        expect(calculateProjectProgress(5, 3).percentage).toBe(100);
        expect(calculateProjectProgress(-1, 3).completedTasks).toBe(0);
    });
});
