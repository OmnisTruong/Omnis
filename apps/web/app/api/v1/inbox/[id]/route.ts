import { NextResponse } from "next/server";

import { taskUpdateSchema } from "@omnis/api-contracts/task";

import { createSupabaseServerClient } from "../../../../../lib/supabase/server";
import { deleteTask, updateTask } from "../../../../../lib/tasks/repository";

const actionSchema = taskUpdateSchema
    .pick({ description: true, dueAt: true, lifeAreaId: true, priority: true, scheduledAt: true, status: true })
    .strict();

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
    const parsed = actionSchema.safeParse(await request.json());

    if (!parsed.success) {
        return NextResponse.json(
            { error: { code: "VALIDATION_ERROR", message: "Invalid Inbox action.", details: parsed.error.flatten() } },
            { status: 422 }
        );
    }

    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
        return NextResponse.json(
            { error: { code: "UNAUTHENTICATED", message: "Authentication is required." } },
            { status: 401 }
        );
    }

    try {
        const { id } = await context.params;
        const data = await updateTask(authData.user.id, id, parsed.data);
        return NextResponse.json({ data });
    } catch (error) {
        const notFound = error instanceof Error && error.message === "TASK_NOT_FOUND";
        return NextResponse.json(
            {
                error: {
                    code: notFound ? "NOT_FOUND" : "INTERNAL_ERROR",
                    message: notFound ? "Inbox item not found." : "Could not update Inbox item."
                }
            },
            { status: notFound ? 404 : 500 }
        );
    }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
        return NextResponse.json(
            { error: { code: "UNAUTHENTICATED", message: "Authentication is required." } },
            { status: 401 }
        );
    }

    try {
        const { id } = await context.params;
        await deleteTask(authData.user.id, id);
        return new NextResponse(null, { status: 204 });
    } catch {
        return NextResponse.json(
            { error: { code: "INTERNAL_ERROR", message: "Could not delete Inbox item." } },
            { status: 500 }
        );
    }
}
