import { describe, expect, it } from "vitest";

import { reminderCreateSchema, reminderUpdateSchema } from "./reminder";

describe("Reminder contracts", () => {
    const base = { idempotencyKey: "reminder-key-123456", message: "Call back", remindAt: "2026-01-01T20:00:00+07:00" };

    it("accepts standalone, Task, and Event reminders", () => {
        expect(reminderCreateSchema.safeParse(base).success).toBe(true);
        const taskResult = reminderCreateSchema.safeParse({ ...base, taskId: "00000000-0000-1000-8000-000000000001" });
        expect(taskResult.success).toBe(true);
        expect(
            reminderCreateSchema.safeParse({ ...base, eventId: "00000000-0000-1000-8000-000000000002" }).success
        ).toBe(true);
    });

    it("rejects two targets and offsetless instants", () => {
        expect(
            reminderCreateSchema.safeParse({
                ...base,
                taskId: "00000000-0000-0000-0000-000000000001",
                eventId: "00000000-0000-0000-0000-000000000002"
            }).success
        ).toBe(false);
        expect(reminderCreateSchema.safeParse({ ...base, remindAt: "2026-01-01T20:00:00" }).success).toBe(false);
    });

    it("allows rescheduling and cancellation updates", () => {
        expect(reminderUpdateSchema.safeParse({ remindAt: "2026-01-02T20:00:00Z" }).success).toBe(true);
        expect(reminderUpdateSchema.safeParse({ status: "cancelled" }).success).toBe(true);
    });
});
