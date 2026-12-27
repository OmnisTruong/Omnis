import { describe, expect, it } from "vitest";

import { createTaskRecord, isTaskOverdue, ownsTask, transitionTask } from "./domain";

const ownerId = "11111111-1111-4111-8111-111111111111";
const otherOwnerId = "22222222-2222-4222-8222-222222222222";
const now = "2026-12-23T20:00:00+07:00";

describe("Task domain", () => {
    it("creates Quick Add tasks with inbox and normal defaults", () => {
        const task = createTaskRecord({ id: "task-1", now, ownerId, title: "Capture this" });

        expect(task.status).toBe("inbox");
        expect(task.priority).toBe("normal");
        expect(task.completedAt).toBeNull();
    });

    it("sets completedAt when moving to done and clears it when reopened", () => {
        const task = createTaskRecord({ id: "task-1", now, ownerId, title: "Finish this" });
        const done = transitionTask(task, "done", now);
        const reopened = transitionTask(done, "todo", "2026-12-24T08:00:00+07:00");

        expect(done.completedAt).toBe(now);
        expect(reopened.completedAt).toBeNull();
        expect(reopened.status).toBe("todo");
    });

    it("does not mutate due date or priority during status transitions", () => {
        const task = {
            ...createTaskRecord({ id: "task-1", now, ownerId, title: "Plan this" }),
            dueAt: "2026-12-25T18:00:00+07:00",
            priority: "high" as const,
            scheduledAt: "2026-12-24T09:00:00+07:00"
        };
        const updated = transitionTask(task, "in_progress", "2026-12-24T09:05:00+07:00");

        expect(updated.dueAt).toBe(task.dueAt);
        expect(updated.priority).toBe("high");
        expect(updated.scheduledAt).toBe(task.scheduledAt);
    });

    it("calculates overdue only for open tasks with a past due date", () => {
        const task = {
            ...createTaskRecord({ id: "task-1", now, ownerId, title: "Overdue" }),
            dueAt: "2026-12-23T19:59:00+07:00"
        };

        expect(isTaskOverdue(task, now)).toBe(true);
        expect(isTaskOverdue({ ...task, status: "done", completedAt: now }, now)).toBe(false);
        expect(isTaskOverdue({ ...task, dueAt: null }, now)).toBe(false);
    });

    it("requires the authenticated owner to match the Task owner", () => {
        const task = createTaskRecord({ id: "task-1", now, ownerId, title: "Private" });

        expect(ownsTask(task, ownerId)).toBe(true);
        expect(ownsTask(task, otherOwnerId)).toBe(false);
    });
});
