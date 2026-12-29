import { z } from "zod";

import { idempotencyKeySchema, instantSchema } from "./index";

export const captureTypeSchema = z.enum(["task", "note", "event", "reminder"]);

export const captureSchema = z.discriminatedUnion("type", [
    z
        .object({
            type: z.literal("task"),
            title: z.string().trim().min(1).max(240),
            projectId: z.string().uuid().optional(),
            lifeAreaId: z.string().uuid().optional(),
            idempotencyKey: idempotencyKeySchema,
            sourceContext: z.record(z.string(), z.unknown()).optional()
        })
        .strict(),
    z
        .object({
            type: z.literal("note"),
            title: z.string().trim().min(1).max(240).optional(),
            body: z.string().trim().min(1).max(50000),
            projectId: z.string().uuid().optional(),
            lifeAreaId: z.string().uuid().optional(),
            idempotencyKey: idempotencyKeySchema,
            sourceContext: z.record(z.string(), z.unknown()).optional()
        })
        .strict(),
    z
        .object({
            type: z.literal("event"),
            title: z.string().trim().min(1).max(240),
            startAt: instantSchema,
            endAt: instantSchema.optional(),
            location: z.string().trim().max(500).optional(),
            description: z.string().max(10000).optional(),
            lifeAreaId: z.string().uuid().optional(),
            idempotencyKey: idempotencyKeySchema,
            sourceContext: z.record(z.string(), z.unknown()).optional()
        })
        .strict(),
    z
        .object({
            type: z.literal("reminder"),
            message: z.string().trim().min(1).max(500),
            remindAt: instantSchema,
            taskId: z.string().uuid().optional(),
            eventId: z.string().uuid().optional(),
            sourceContext: z.record(z.string(), z.unknown()).optional(),
            idempotencyKey: idempotencyKeySchema
        })
        .strict()
]);

export type CaptureInput = z.infer<typeof captureSchema>;
