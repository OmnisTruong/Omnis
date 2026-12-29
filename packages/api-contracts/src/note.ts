import { z } from "zod";

import { idempotencyKeySchema, paginationRequestSchema } from "./index";

const noteTitleSchema = z.string().trim().max(240).nullable().optional();
const noteBodySchema = z.string().max(50_000);
const noteLinkIdsSchema = z.array(z.string().uuid()).max(100);

export const noteCreateSchema = z
    .object({
        title: noteTitleSchema,
        bodyMarkdown: noteBodySchema.min(1),
        lifeAreaId: z.string().uuid().nullable().optional(),
        idempotencyKey: idempotencyKeySchema.optional()
    })
    .strict();

export const noteUpdateSchema = z
    .object({
        title: noteTitleSchema,
        bodyMarkdown: noteBodySchema.min(1).optional(),
        lifeAreaId: z.string().uuid().nullable().optional()
    })
    .strict()
    .refine((value) => Object.keys(value).length > 0, { message: "At least one field is required." });

export const noteListQuerySchema = paginationRequestSchema.extend({
    lifeAreaId: z.string().uuid().optional(),
    search: z.string().trim().max(120).optional()
});

export const noteLinksSchema = z
    .object({
        taskIds: noteLinkIdsSchema.default([]),
        projectIds: noteLinkIdsSchema.default([])
    })
    .strict()
    .superRefine((value, context) => {
        if (new Set(value.taskIds).size !== value.taskIds.length) {
            context.addIssue({ code: "custom", message: "Duplicate Task links are not allowed.", path: ["taskIds"] });
        }
        if (new Set(value.projectIds).size !== value.projectIds.length) {
            context.addIssue({
                code: "custom",
                message: "Duplicate Project links are not allowed.",
                path: ["projectIds"]
            });
        }
    });

export const noteSchema = z.object({
    id: z.string().uuid(),
    owner_id: z.string().uuid(),
    title: z.string().nullable(),
    body_markdown: z.string(),
    life_area_id: z.string().uuid().nullable(),
    created_at: z.string().datetime({ offset: true }),
    updated_at: z.string().datetime({ offset: true }),
    deleted_at: z.string().datetime({ offset: true }).nullable()
});

export type NoteCreateInput = z.infer<typeof noteCreateSchema>;
export type NoteUpdateInput = z.infer<typeof noteUpdateSchema>;
export type NoteListQuery = z.infer<typeof noteListQuerySchema>;
export type NoteLinksInput = z.infer<typeof noteLinksSchema>;
