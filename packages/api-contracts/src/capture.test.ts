import { describe, expect, it } from "vitest";

import { captureSchema } from "./capture";

describe("capture contract", () => {
    const idempotencyKey = "capture-2026-12-23-001";

    it("accepts a minimal Task", () => {
        expect(captureSchema.safeParse({ type: "task", title: "Buy milk", idempotencyKey }).success).toBe(true);
    });

    it("requires a title or body for Note", () => {
        expect(captureSchema.safeParse({ type: "note", body: "Reference", idempotencyKey }).success).toBe(true);
        expect(captureSchema.safeParse({ type: "note", idempotencyKey }).success).toBe(false);
    });

    it("requires Event start time and Reminder time", () => {
        expect(
            captureSchema.safeParse({
                type: "event",
                title: "Meeting",
                startAt: "2026-12-23T20:00:00+07:00",
                idempotencyKey
            }).success
        ).toBe(true);
        expect(
            captureSchema.safeParse({
                type: "reminder",
                message: "Call",
                remindAt: "2026-12-23T20:00:00+07:00",
                idempotencyKey
            }).success
        ).toBe(true);
    });

    it("keeps context optional but validated when supplied", () => {
        expect(
            captureSchema.safeParse({ type: "task", title: "Task", lifeAreaId: "not-a-uuid", idempotencyKey }).success
        ).toBe(false);
        expect(
            captureSchema.safeParse({
                type: "task",
                title: "Task",
                sourceContext: { source: "project" },
                idempotencyKey
            }).success
        ).toBe(true);
    });
});
