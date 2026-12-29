import { z } from "zod";

import { dateOnlySchema, instantSchema } from "./index";

export const recurringTaskRuleSchema = z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("daily"), interval: z.number().int().min(1).max(365).default(1) }).strict(),
    z.object({ kind: z.literal("weekdays"), weekdays: z.array(z.number().int().min(0).max(6)).min(1).max(7) }).strict(),
    z.object({ kind: z.literal("weekly"), interval: z.number().int().min(1).max(52).default(1) }).strict(),
    z.object({ kind: z.literal("monthly") }).strict()
]);

export const recurringTaskCreateSchema = z.object({
    title: z.string().trim().min(1).max(240),
    description: z.string().max(10000).optional(),
    rule: recurringTaskRuleSchema,
    startOn: dateOnlySchema,
    endOn: dateOnlySchema.optional(),
    localTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
    timezone: z.string().min(1).max(100)
}).strict().refine((value) => !value.endOn || value.endOn >= value.startOn, {
    message: "endOn must be on or after startOn.",
    path: ["endOn"]
});

export const recurringTaskGenerateSchema = z.object({
    from: dateOnlySchema,
    to: dateOnlySchema
}).strict().refine((value) => value.from <= value.to, {
    message: "from must be on or before to.",
    path: ["to"]
});

export const recurringTaskOccurrenceUpdateSchema = z.object({
    title: z.string().trim().min(1).max(240).optional(),
    description: z.string().max(10000).nullable().optional(),
    scheduledAt: instantSchema.nullable().optional(),
    dueAt: instantSchema.nullable().optional(),
    status: z.enum(["inbox", "todo", "in_progress", "waiting", "done", "cancelled"]).optional()
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field must be provided.");

export type RecurringTaskRule = z.infer<typeof recurringTaskRuleSchema>;
export type RecurringTaskCreateInput = z.infer<typeof recurringTaskCreateSchema>;
export type RecurringTaskGenerateInput = z.infer<typeof recurringTaskGenerateSchema>;
export type RecurringTaskOccurrenceUpdateInput = z.infer<typeof recurringTaskOccurrenceUpdateSchema>;
