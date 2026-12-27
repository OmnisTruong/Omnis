import { describe, expect, it } from "vitest";

import {
    apiErrorSchema,
    dateOnlySchema,
    idempotencyKeySchema,
    paginatedResponseSchema,
    paginationRequestSchema,
    parseDateOnly,
    parseInstant,
    requestMetadataSchema
} from "./index";

describe("API contracts", () => {
    it("accepts the stable structured error shape", () => {
        const result = apiErrorSchema.safeParse({
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid task data.",
                details: { fieldErrors: { title: ["Required"] } }
            }
        });

        expect(result.success).toBe(true);
    });

    it("defaults pagination and caps page size", () => {
        expect(paginationRequestSchema.parse({})).toEqual({ page: 1, pageSize: 20 });
        expect(paginationRequestSchema.safeParse({ pageSize: 101 }).success).toBe(false);
    });

    it("wraps typed data with predictable pagination metadata", () => {
        const schema = paginatedResponseSchema(dateOnlySchema);
        const result = schema.safeParse({
            data: ["2026-12-23"],
            pagination: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 }
        });

        expect(result.success).toBe(true);
    });

    it("keeps date-only values separate from timezone instants", () => {
        expect(parseDateOnly("2026-12-23")).toBe("2026-12-23");
        expect(parseInstant("2026-12-23T20:00:00+07:00")).toBe("2026-12-23T20:00:00+07:00");
        expect(dateOnlySchema.safeParse("2026-12-23T00:00:00Z").success).toBe(false);
    });

    it("requires a sufficiently stable idempotency key", () => {
        expect(idempotencyKeySchema.safeParse("short").success).toBe(false);
        expect(idempotencyKeySchema.safeParse("capture-task-2026-12-23-001").success).toBe(true);
    });

    it("requires correlation ID and validates optional idempotency metadata", () => {
        const result = requestMetadataSchema.safeParse({
            correlationId: "123e4567-e89b-12d3-a456-426614174000",
            idempotencyKey: "capture-task-2026-12-23-001"
        });

        expect(result.success).toBe(true);
    });
});
