import { z } from "zod";

import { dateOnlySchema } from "./index";

export const todayQuerySchema = z
    .object({
        date: dateOnlySchema.optional(),
        agendaLimit: z.coerce.number().int().min(1).max(100).default(50),
        overdueLimit: z.coerce.number().int().min(1).max(100).default(50),
        importantLimit: z.coerce.number().int().min(1).max(100).default(50)
    })
    .strict();

export const todayItemSchema = z.object({
    id: z.string().uuid(),
    title: z.string(),
    type: z.enum(["event", "task"]),
    startAt: z.string().datetime({ offset: true }),
    endAt: z.string().datetime({ offset: true }).nullable(),
    status: z.string().nullable(),
    priority: z.string().nullable()
});

export const todayResponseSchema = z.object({
    date: dateOnlySchema,
    timezone: z.string(),
    nextUp: todayItemSchema.nullable(),
    agenda: z.array(todayItemSchema),
    overdueTasks: z.array(todayItemSchema),
    importantUnscheduled: z.array(todayItemSchema),
    inboxCount: z.number().int().min(0),
    activeProjectCount: z.number().int().min(0)
});

export type TodayQuery = z.infer<typeof todayQuerySchema>;
export type TodayItem = z.infer<typeof todayItemSchema>;
export type TodayResponse = z.infer<typeof todayResponseSchema>;
