import { z } from "zod";

import { dateOnlySchema, idempotencyKeySchema } from "./index";

const reviewLimitSchema = z.coerce.number().int().min(1).max(100).default(50);
const localTimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must use HH:mm format.");

export const reviewQuerySchema = z
    .object({
        date: dateOnlySchema.optional(),
        taskLimit: reviewLimitSchema,
        projectLimit: reviewLimitSchema,
        activityLimit: reviewLimitSchema
    })
    .strict();

export const reviewTaskSchema = z.object({
    id: z.string().uuid(),
    title: z.string(),
    status: z.string(),
    priority: z.string(),
    scheduledAt: z.string().datetime({ offset: true }).nullable(),
    dueAt: z.string().datetime({ offset: true }).nullable(),
    completedAt: z.string().datetime({ offset: true }).nullable(),
    lifeAreaId: z.string().uuid().nullable(),
    lifeAreaName: z.string().nullable()
});

export const reviewProjectSchema = z.object({
    id: z.string().uuid(),
    name: z.string(),
    status: z.string(),
    summary: z.string().nullable(),
    targetDate: dateOnlySchema.nullable()
});

export const lifeAreaActivitySchema = z.object({
    lifeAreaId: z.string().uuid().nullable(),
    lifeAreaName: z.string(),
    completedCount: z.number().int().min(0),
    openCount: z.number().int().min(0)
});

export const reviewRangeSchema = z.object({
    startDate: dateOnlySchema,
    endDate: dateOnlySchema,
    timezone: z.string(),
    weekStartDay: z.number().int().min(0).max(6)
});

export const dailyReviewResponseSchema = z.object({
    range: reviewRangeSchema,
    completed: z.array(reviewTaskSchema),
    open: z.array(reviewTaskSchema),
    overdue: z.array(reviewTaskSchema),
    rescheduleCandidates: z.array(reviewTaskSchema)
});

export const weeklyReviewResponseSchema = z.object({
    range: reviewRangeSchema,
    activeProjects: z.array(reviewProjectSchema),
    overdue: z.array(reviewTaskSchema),
    unscheduled: z.array(reviewTaskSchema),
    completed: z.array(reviewTaskSchema),
    activityByLifeArea: z.array(lifeAreaActivitySchema)
});

const reviewActionFields = {
    taskId: z.string().uuid(),
    localTime: localTimeSchema.optional(),
    confirmed: z.literal(true),
    idempotencyKey: idempotencyKeySchema.optional()
};

export const reviewRescheduleSchema = z
    .object({
        ...reviewActionFields,
        targetDate: dateOnlySchema
    })
    .strict();

export const reviewTomorrowSchema = z.object(reviewActionFields).strict();

export type ReviewQuery = z.infer<typeof reviewQuerySchema>;
export type ReviewTask = z.infer<typeof reviewTaskSchema>;
export type ReviewProject = z.infer<typeof reviewProjectSchema>;
export type DailyReviewResponse = z.infer<typeof dailyReviewResponseSchema>;
export type WeeklyReviewResponse = z.infer<typeof weeklyReviewResponseSchema>;
export type ReviewRescheduleInput = z.infer<typeof reviewRescheduleSchema>;
export type ReviewTomorrowInput = z.infer<typeof reviewTomorrowSchema>;
