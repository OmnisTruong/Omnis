import { describe, expect, it } from "vitest";

import { todayQuerySchema } from "./today";

describe("todayQuerySchema", () => {
    it("applies bounded defaults", () => {
        expect(todayQuerySchema.parse({})).toEqual({ agendaLimit: 50, overdueLimit: 50, importantLimit: 50 });
    });

    it("rejects limits above the read-model bound", () => {
        expect(todayQuerySchema.safeParse({ agendaLimit: 101 }).success).toBe(false);
    });
});
