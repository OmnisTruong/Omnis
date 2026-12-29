import { NextResponse } from "next/server";
import { z } from "zod";

import { apiErrorSchema } from "@omnis/api-contracts";
import { taskCreateSchema, taskListQuerySchema } from "@omnis/api-contracts/task";

import { createSupabaseServerClient } from "../../../../lib/supabase/server";
import { insertTask, listTasks } from "../../../../lib/tasks/repository";

function errorResponse(code: z.infer<typeof apiErrorSchema>["error"]["code"], message: string, status: number, details?: unknown) {
    return NextResponse.json({ error: { code, message, details } }, { status });
}

export async function GET(request: Request) {
    const query = taskListQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));

    if (!query.success) {
        return errorResponse("VALIDATION_ERROR", "Invalid task filters.", 422, query.error.flatten());
    }

    try {
        const result = await listTasks(query.data);
        return NextResponse.json({
            data: result.data,
            pagination: {
                page: query.data.page,
                pageSize: query.data.pageSize,
                totalItems: result.totalItems,
                totalPages: Math.ceil(result.totalItems / query.data.pageSize)
            }
        });
    } catch (error) {
        const code = error instanceof Error ? error.message : "INTERNAL_ERROR";
        const notConfigured = code === "SUPABASE_NOT_CONFIGURED";
        const unauthenticated = code === "UNAUTHENTICATED";
        return errorResponse(
            notConfigured ? "SERVICE_UNAVAILABLE" : unauthenticated ? "UNAUTHENTICATED" : "INTERNAL_ERROR",
            notConfigured
                ? "Data services are not configured."
                : unauthenticated
                  ? "Authentication is required."
                  : "Could not load tasks.",
            notConfigured ? 503 : unauthenticated ? 401 : 500
        );
    }
}

export async function POST(request: Request) {
    const parsed = taskCreateSchema.safeParse(await request.json());

    if (!parsed.success) {
        return errorResponse("VALIDATION_ERROR", "Invalid task data.", 422, parsed.error.flatten());
    }

    try {
        const supabase = await createSupabaseServerClient();
        const { data: authData, error: authError } = await supabase.auth.getUser();

        if (authError || !authData.user) {
            return errorResponse("UNAUTHENTICATED", "Authentication is required.", 401);
        }

        const data = await insertTask(authData.user.id, parsed.data);
        return NextResponse.json({ data }, { status: 201 });
    } catch (error) {
        const code = error instanceof Error ? error.message : "INTERNAL_ERROR";
        if (code === "OWNERSHIP_REFERENCE_INVALID") {
            return errorResponse("FORBIDDEN", "Referenced records are not owned by this account.", 403);
        }
        return errorResponse("INTERNAL_ERROR", "Could not create task.", 500);
    }
}
