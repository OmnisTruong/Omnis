import { z } from "zod";

import { instantSchema, idempotencyKeySchema, paginationRequestSchema } from "./index";

export const reminderStatusSchema = z.enum(["scheduled", "cancelled", "fired"]);
export const notificationChannelSchema = z.enum(["in_app", "expo_push"]);
export const deliveryStateSchema = z.enum(["pending", "processing", "sent", "retryable_failed", "permanent_failed"]);

export const reminderCreateSchema = z
    .object({
        message: z.string().trim().min(1).max(500),
        remindAt: instantSchema,
        sourceContext: z.record(z.string(), z.unknown()).optional(),
        idempotencyKey: idempotencyKeySchema.optional(),
        taskId: z.string().uuid().optional(),
        eventId: z.string().uuid().optional()
    })
    .strict()
    .refine((value) => !(value.taskId && value.eventId), {
        message: "A reminder can reference at most one target."
    });

export const reminderUpdateSchema = z
    .object({
        message: z.string().trim().min(1).max(500).optional(),
        remindAt: instantSchema.optional(),
        status: z.enum(["scheduled", "cancelled"]).optional(),
        taskId: z.string().uuid().nullable().optional(),
        eventId: z.string().uuid().nullable().optional()
    })
    .strict()
    .refine((value) => !(value.taskId && value.eventId), {
        message: "A reminder can reference at most one target."
    });

export const reminderListQuerySchema = paginationRequestSchema.extend({
    status: reminderStatusSchema.optional(),
    from: instantSchema.optional(),
    to: instantSchema.optional()
});

export type ReminderCreateInput = z.infer<typeof reminderCreateSchema>;
export type ReminderUpdateInput = z.infer<typeof reminderUpdateSchema>;
export type ReminderListQuery = z.infer<typeof reminderListQuerySchema>;
export type ReminderStatus = z.infer<typeof reminderStatusSchema>;
export type DeliveryState = z.infer<typeof deliveryStateSchema>;
