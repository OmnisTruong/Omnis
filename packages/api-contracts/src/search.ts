import { z } from "zod";

import { dateOnlySchema, paginationRequestSchema } from "./index";

export const searchResultTypeSchema = z.enum(["task", "project", "event", "note"]);

export const searchQuerySchema = paginationRequestSchema.extend({
    q: z.string().trim().min(1).max(120),
    type: searchResultTypeSchema.optional(),
    lifeAreaId: z.string().uuid().optional(),
    status: z.string().trim().min(1).max(40).optional(),
    from: dateOnlySchema.optional(),
    to: dateOnlySchema.optional()
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;
export type SearchResultType = z.infer<typeof searchResultTypeSchema>;
