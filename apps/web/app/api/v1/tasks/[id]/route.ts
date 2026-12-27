import { NextResponse } from "next/server";

import { taskUpdateSchema } from "@omnis/api-contracts/task";

import { createSupabaseServerClient } from "../../../../../lib/supabase/server";
import { deleteTask, getTask, updateTask } from "../../../../../lib/tasks/repository";

/**
 * Updates one owner-scoped Task.
 *
 * @param {Request} request - Incoming PATCH request.
 * @param {{ params: Promise<{ id: string }> }} context - Dynamic route context.
 * @returns {Promise<NextResponse>} Updated Task or a stable error response.
 */
/**
 * Returns one owner-scoped Task.
 *
 * @param {Request} _request - Incoming GET request.
 * @param {{ params: Promise<{ id: string }> }} context - Dynamic route context.
 * @returns {Promise<NextResponse>} Task data or a stable error response.
 */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
        return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
    }

    try {
        const { id } = await context.params;
        const data = await getTask(authData.user.id, id);
        return NextResponse.json({ data });
    } catch (error) {
        const code = error instanceof Error ? error.message : "TASK_READ_FAILED";
        return NextResponse.json({ error: { code: code === "TASK_NOT_FOUND" ? "NOT_FOUND" : "INTERNAL_ERROR", message: code === "TASK_NOT_FOUND" ? "Task not found." : "Could not load task." } }, { status: code === "TASK_NOT_FOUND" ? 404 : 500 });
    }
}

/**
 * Updates one owner-scoped Task.
 *
 * @param {Request} request - Incoming PATCH request.
 * @param {{ params: Promise<{ id: string }> }} context - Dynamic route context.
 * @returns {Promise<NextResponse>} Updated Task or a stable error response.
 */
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
    const parsed = taskUpdateSchema.safeParse(await request.json());

    if (!parsed.success) {
        return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid task data.", details: parsed.error.flatten() } }, { status: 422 });
    }

    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
        return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
    }

    try {
        const { id } = await context.params;
        const data = await updateTask(authData.user.id, id, parsed.data);
        return NextResponse.json({ data });
    } catch (error) {
        const code = error instanceof Error ? error.message : "TASK_UPDATE_FAILED";
        return NextResponse.json({ error: { code: code === "TASK_NOT_FOUND" ? "NOT_FOUND" : "INTERNAL_ERROR", message: code === "TASK_NOT_FOUND" ? "Task not found." : "Could not update task." } }, { status: code === "TASK_NOT_FOUND" ? 404 : 500 });
    }
}

/**
 * Soft-deletes one owner-scoped Task.
 *
 * @param {Request} _request - Incoming DELETE request.
 * @param {{ params: Promise<{ id: string }> }} context - Dynamic route context.
 * @returns {Promise<NextResponse>} Empty success or a stable error response.
 */
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
        return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
    }

    try {
        const { id } = await context.params;
        await deleteTask(authData.user.id, id);
        return new NextResponse(null, { status: 204 });
    } catch {
        return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not delete task." } }, { status: 500 });
    }
}
