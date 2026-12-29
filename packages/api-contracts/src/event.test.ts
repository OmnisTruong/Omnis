import { describe, expect, it } from "vitest";

import { eventCreateSchema, eventUpdateSchema } from "./event";

describe("Event contracts", () => {
    const valid = { endAt: "2026-01-01T11:00:00Z", startAt: "2026-01-01T10:00:00Z", title: "Planning" };

    it("accepts an explicit offset and rejects a reversed interval", () => {
        expect(eventCreateSchema.safeParse(valid).success).toBe(true);
        expect(eventCreateSchema.safeParse({ ...valid, endAt: valid.startAt }).success).toBe(false);
        expect(eventCreateSchema.safeParse({ ...valid, startAt: "2026-01-01T10:00:00" }).success).toBe(false);
    });

    it("allows partial updates but validates both supplied endpoints", () => {
        expect(eventUpdateSchema.safeParse({ title: "Renamed" }).success).toBe(true);
        expect(eventUpdateSchema.safeParse({ endAt: "2026-01-01T09:00:00Z", startAt: valid.startAt }).success).toBe(
            false
        );
    });
});
