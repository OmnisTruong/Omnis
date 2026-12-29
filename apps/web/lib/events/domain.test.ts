import { describe, expect, it } from "vitest";

import { buildCalendarTimeline, eventsOverlap, formatCalendarInstant, isValidEventWindow } from "./domain";

const event = (id: string, start_at: string, end_at: string) => ({
    description: null,
    end_at,
    id,
    life_area_id: null,
    location: null,
    start_at,
    title: id,
    type: "event" as const
});

describe("Event and calendar domain", () => {
    it("requires an end after the start", () => {
        expect(isValidEventWindow("2026-01-01T10:00:00Z", "2026-01-01T11:00:00Z")).toBe(true);
        expect(isValidEventWindow("2026-01-01T10:00:00Z", "2026-01-01T10:00:00Z")).toBe(false);
    });

    it("treats adjacent intervals as non-overlapping", () => {
        expect(
            eventsOverlap(
                event("a", "2026-01-01T10:00:00Z", "2026-01-01T11:00:00Z"),
                event("b", "2026-01-01T11:00:00Z", "2026-01-01T12:00:00Z")
            )
        ).toBe(false);
    });

    it("keeps overlap warnings and overdue tasks separate", () => {
        const result = buildCalendarTimeline(
            [
                event("a", "2026-01-01T10:00:00Z", "2026-01-01T12:00:00Z"),
                event("b", "2026-01-01T11:00:00Z", "2026-01-01T13:00:00Z")
            ],
            [
                {
                    due_at: "2025-12-31T10:00:00Z",
                    id: "task-1",
                    scheduled_at: "2025-12-31T09:00:00Z",
                    status: "todo",
                    title: "Old task",
                    type: "task"
                }
            ],
            "2026-01-01T09:00:00Z"
        );
        expect(result.appointments).toHaveLength(2);
        expect(
            result.appointments.every(
                (item) => item.type === "event" && "hasOverlapWarning" in item && item.hasOverlapWarning
            )
        ).toBe(true);
        expect(result.overdueTasks).toHaveLength(1);
        expect(result.overdueTasks[0].type).toBe("task");
    });

    it("renders an instant in the requested IANA timezone", () => {
        expect(formatCalendarInstant("2026-01-01T00:00:00Z", "Asia/Ho_Chi_Minh", { timeStyle: "short" })).toMatch(
            /7:00/
        );
    });
});
