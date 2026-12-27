import { z } from "zod";

import { dateOnlySchema, paginationRequestSchema } from "./index";

export const projectStatusSchema = z.enum(["planned", "active", "on_hold", "completed", "cancelled"]);

export const projectCreateSchema = z
    .object({
        name: z.string().trim().min(1).max(240),
        summary: z.string().max(10000).optional(),
        lifeAreaId: z.string().uuid(),
        status: projectStatusSchema.optional(),
        targetDate: dateOnlySchema.optional(),
        workContext: z.string().trim().max(120).optional()
    })
    .strict();

export const projectUpdateSchema = projectCreateSchema.partial().strict();

export const projectListQuerySchema = paginationRequestSchema.extend({
    status: projectStatusSchema.optional(),
    lifeAreaId: z.string().uuid().optional(),
    search: z.string().trim().max(120).optional()
});

export type ProjectCreateInput = z.infer<typeof projectCreateSchema>;
export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>;
export type ProjectListQuery = z.infer<typeof projectListQuerySchema>;
