import { describe, expect, it } from "vitest";

import { classifyReviewTasks, groupLifeAreaActivity, localWeekRange } from "./domain";

describe("review domain", () => {
    it("derives week boundaries using the profile week start", () => {
        const monday = localWeekRange("2026-01-01", "UTC", 1);
        expect(monday.startDate).toBe("2025-12-29");
        expect(monday.endDate).toBe("2026-01-05");
    });

    it("supports every week-start day", () => {
        for (let weekStartDay = 0; weekStartDay <= 6; weekStartDay += 1) {
            const result = localWeekRange("2026-01-07", "UTC", weekStartDay);
            expect(result.weekStartDay).toBe(weekStartDay);
            expect(Date.parse(`${result.endDate}T00:00:00Z`) - Date.parse(`${result.startDate}T00:00:00Z`)).toBe(
                7 * 86_400_000
            );
        }
    });

    it("keeps overdue and pre-range candidates in separate read-only classifications", () => {
        const result = classifyReviewTasks(
            [
                {
                    completed_at: null,
                    due_at: "2026-01-02T09:00:00Z",
                    id: "overdue",
                    life_area_id: null,
                    priority: "normal",
                    scheduled_at: "2026-01-07T09:00:00Z",
                    status: "todo",
                    title: "Overdue"
                },
                {
                    completed_at: null,
                    due_at: null,
                    id: "candidate",
                    life_area_id: null,
                    priority: "normal",
                    scheduled_at: "2026-01-06T09:00:00Z",
                    status: "todo",
                    title: "Candidate"
                },
                {
                    completed_at: null,
                    due_at: null,
                    id: "closed",
                    life_area_id: null,
                    priority: "normal",
                    scheduled_at: "2026-01-06T09:00:00Z",
                    status: "done",
                    title: "Closed"
                }
            ],
            { from: "2026-01-07T00:00:00Z", to: "2026-01-08T00:00:00Z" },
            "2026-01-07T12:00:00Z"
        );
        expect(result.overdue.map((task) => task.id)).toEqual(["overdue"]);
        expect(result.rescheduleCandidates.map((task) => task.id)).toEqual(["candidate"]);
    });

    it("groups activity and keeps unassigned records", () => {
        const result = groupLifeAreaActivity([
            {
                completed_at: "2026-01-01T00:00:00Z",
                due_at: null,
                id: "a",
                life_area_id: null,
                life_area_name: null,
                priority: "normal",
                scheduled_at: null,
                status: "done",
                title: "Done"
            },
            {
                completed_at: null,
                due_at: null,
                id: "b",
                life_area_id: null,
                life_area_name: null,
                priority: "normal",
                scheduled_at: null,
                status: "todo",
                title: "Open"
            }
        ]);
        expect(result).toEqual([{ completedCount: 1, lifeAreaId: null, lifeAreaName: "Unassigned", openCount: 1 }]);
    });
});
