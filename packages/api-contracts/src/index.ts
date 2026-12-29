import { z } from "zod";

export const apiErrorCodeSchema = z.enum([
    "VALIDATION_ERROR",
    "UNAUTHENTICATED",
    "FORBIDDEN",
    "NOT_FOUND",
    "CONFLICT",
    "INTERNAL_ERROR",
    "IDEMPOTENCY_KEY_REUSED",
    "SERVICE_UNAVAILABLE"
]);

export const apiErrorSchema = z.object({
    error: z.object({
        code: apiErrorCodeSchema,
        message: z.string().min(1).max(240),
        details: z.unknown().optional()
    })
});

export type ApiError = z.infer<typeof apiErrorSchema>;

export const paginationRequestSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20)
});

export const paginationSchema = z.object({
    page: z.number().int().min(1),
    pageSize: z.number().int().min(1).max(100),
    totalItems: z.number().int().min(0),
    totalPages: z.number().int().min(0)
});

export type PaginationRequest = z.infer<typeof paginationRequestSchema>;
export type Pagination = z.infer<typeof paginationSchema>;

export const paginatedResponseSchema = <T extends z.ZodType>(itemSchema: T) =>
    z.object({
        data: z.array(itemSchema),
        pagination: paginationSchema
    });

export const dateOnlySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD.");
export const instantSchema = z.string().datetime({ offset: true });

export const idempotencyKeySchema = z.string().trim().min(16).max(255);

export const requestMetadataSchema = z.object({
    correlationId: z.string().uuid(),
    idempotencyKey: idempotencyKeySchema.optional()
});

export type RequestMetadata = z.infer<typeof requestMetadataSchema>;

/**
 * Parses a date-only value without converting it to a timezone instant.
 *
 * @param {unknown} value - External date-only input.
 * @returns {string} Validated YYYY-MM-DD value.
 */
export function parseDateOnly(value: unknown): string {
    return dateOnlySchema.parse(value);
}

/**
 * Parses an instant while preserving its explicit timezone offset.
 *
 * @param {unknown} value - External timestamp input.
 * @returns {string} Validated ISO timestamp with offset.
 */
export function parseInstant(value: unknown): string {
    return instantSchema.parse(value);
}
