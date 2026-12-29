import { describe, expect, it } from "vitest";

import { buildTodayModel, localDateForInstant, localDayRange } from "./domain";

const event = (id: string, start: string, end: string) => ({ end_at: end, id, start_at: start, title: `Event ${id}` });
const task = (
    id: string,
    status = "todo",
    scheduled_at: string | null = null,
    due_at: string | null = null,
    priority = "normal"
) => ({ due_at, id, priority, scheduled_at, status, title: `Task ${id}` });

describe("Today domain", () => {
    it("uses the profile timezone for date and DST-aware day bounds", () => {
        expect(localDateForInstant("2026-03-08T07:30:00Z", "America/Los_Angeles")).toBe("2026-03-07");
        const range = localDayRange("2026-03-08", "America/Los_Angeles");
        expect(Date.parse(range.to) - Date.parse(range.from)).toBe(23 * 60 * 60 * 1000);
    });

    it("keeps mixed appointments chronological and preserves discriminators", () => {
        const result = buildTodayModel(
            [event("e1", "2026-01-02T08:00:00Z", "2026-01-02T09:00:00Z")],
            [task("t1", "todo", "2026-01-02T07:00:00Z")],
            "2026-01-02T06:00:00Z",
            "UTC",
            "2026-01-02"
        );
        expect(result.agenda.map((item) => `${item.type}:${item.id}`)).toEqual(["task:t1", "event:e1"]);
    });

    it("excludes closed overdue and scheduled tasks from important unscheduled", () => {
        const result = buildTodayModel(
            [],
            [
                task("open", "todo", null, "2026-01-01T10:00:00Z", "high"),
                task("done", "done", null, "2026-01-01T10:00:00Z", "high"),
                task("scheduled", "todo", "2026-01-02T10:00:00Z", null, "high")
            ],
            "2026-01-02T12:00:00Z",
            "UTC",
            "2026-01-02"
        );
        expect(result.overdueTasks.map((item) => item.id)).toEqual(["open"]);
        expect(result.importantUnscheduled.map((item) => item.id)).toEqual(["open"]);
    });
});
