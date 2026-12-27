import { z } from "zod";

import { dateOnlySchema, instantSchema, idempotencyKeySchema, paginationRequestSchema } from "./index";

export const taskStatusSchema = z.enum(["inbox", "todo", "in_progress", "waiting", "done", "cancelled"]);
export const taskPrioritySchema = z.enum(["low", "normal", "high"]);

export const taskCreateSchema = z
    .object({
        title: z.string().trim().min(1).max(240),
        description: z.string().max(10000).optional(),
        status: taskStatusSchema.optional(),
        priority: taskPrioritySchema.optional(),
        lifeAreaId: z.string().uuid().optional(),
        scheduledAt: instantSchema.optional(),
        dueAt: instantSchema.optional(),
        estimatedMinutes: z.number().int().positive().optional(),
        sourceContext: z.record(z.string(), z.unknown()).optional(),
        idempotencyKey: idempotencyKeySchema.optional()
    })
    .strict();

export const taskUpdateSchema = taskCreateSchema
    .omit({ idempotencyKey: true })
    .partial()
    .extend({
        completedAt: instantSchema.nullable().optional()
    })
    .strict();

export const taskListQuerySchema = paginationRequestSchema.extend({
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    lifeAreaId: z.string().uuid().optional(),
    projectId: z.string().uuid().optional(),
    search: z.string().trim().max(120).optional(),
    scheduledFrom: instantSchema.optional(),
    scheduledTo: instantSchema.optional(),
    dueFrom: instantSchema.optional(),
    dueTo: instantSchema.optional(),
    date: dateOnlySchema.optional()
});

export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type TaskCreateInput = z.infer<typeof taskCreateSchema>;
export type TaskUpdateInput = z.infer<typeof taskUpdateSchema>;
export type TaskListQuery = z.infer<typeof taskListQuerySchema>;
