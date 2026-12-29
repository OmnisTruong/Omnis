import { z } from "zod";

import { dateOnlySchema, instantSchema, paginationRequestSchema } from "./index";

const eventWindowSchema = {
    startAt: instantSchema,
    endAt: instantSchema
};

function validateEventWindow(
    value: { endAt?: unknown; startAt?: unknown },
    context: z.RefinementCtx,
    required: boolean
) {
    if (
        typeof value.startAt !== "string" ||
        typeof value.endAt !== "string" ||
        (!required && (value.startAt === undefined || value.endAt === undefined))
    ) {
        return;
    }
    if (Date.parse(value.endAt) <= Date.parse(value.startAt)) {
        context.addIssue({
            code: "custom",
            path: ["endAt"],
            message: "End time must be after start time."
        });
    }
}

function withEventWindowValidation<T extends z.ZodRawShape>(schema: z.ZodObject<T>) {
    return schema.superRefine((value, context) => {
        validateEventWindow(value, context, true);
    });
}

function withOptionalEventWindowValidation<T extends z.ZodRawShape>(schema: z.ZodObject<T>) {
    return schema.superRefine((value, context) => {
        validateEventWindow(value, context, false);
    });
}

export const eventCreateSchema = withEventWindowValidation(
    z
        .object({
            title: z.string().trim().min(1).max(240),
            ...eventWindowSchema,
            location: z.string().trim().max(500).optional(),
            description: z.string().max(10000).optional(),
            lifeAreaId: z.string().uuid().optional(),
            sourceContext: z.record(z.string(), z.unknown()).optional()
        })
        .strict()
);

export const eventUpdateSchema = withOptionalEventWindowValidation(
    z
        .object({
            title: z.string().trim().min(1).max(240),
            ...eventWindowSchema,
            location: z.string().trim().max(500).nullable(),
            description: z.string().max(10000).nullable(),
            lifeAreaId: z.string().uuid().nullable(),
            sourceContext: z.record(z.string(), z.unknown()).nullable()
        })
        .strict()
        .partial()
);

export const eventListQuerySchema = paginationRequestSchema.extend({
    from: instantSchema.optional(),
    to: instantSchema.optional(),
    date: dateOnlySchema.optional(),
    lifeAreaId: z.string().uuid().optional(),
    search: z.string().trim().max(120).optional()
});

export type EventCreateInput = z.infer<typeof eventCreateSchema>;
export type EventUpdateInput = z.infer<typeof eventUpdateSchema>;
export type EventListQuery = z.infer<typeof eventListQuerySchema>;
