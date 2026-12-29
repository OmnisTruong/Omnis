import type { TaskCreateInput, TaskListQuery, TaskUpdateInput } from "@omnis/api-contracts/task";

import { createSupabaseServerClient } from "../supabase/server";

/**
 * Lists only Tasks visible to the authenticated owner.
 *
 * @param {TaskListQuery} query - Validated Task filters and pagination.
 * @returns {Promise<{ data: unknown[]; totalItems: number }>} Owner-scoped Task rows.
 */
export async function listTasks(query: TaskListQuery) {
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
        throw new Error("UNAUTHENTICATED");
    }

    const from = (query.page - 1) * query.pageSize;
    const to = from + query.pageSize - 1;
    let request = supabase
        .from("tasks")
        .select("*", { count: "exact" })
        .eq("owner_id", authData.user.id)
        .is("deleted_at", null)
        .range(from, to)
        .order("created_at", { ascending: false });

    if (query.status) {
        request = request.eq("status", query.status);
    }
    if (query.priority) {
        request = request.eq("priority", query.priority);
    }
    if (query.lifeAreaId) {
        request = request.eq("life_area_id", query.lifeAreaId);
    }
    if (query.projectId) {
        request = request.eq("project_id", query.projectId);
    }
    if (query.search) {
        request = request.ilike("title", `%${query.search}%`);
    }
    if (query.scheduledFrom) {
        request = request.gte("scheduled_at", query.scheduledFrom);
    }
    if (query.scheduledTo) {
        request = request.lte("scheduled_at", query.scheduledTo);
    }
    if (query.dueFrom) {
        request = request.gte("due_at", query.dueFrom);
    }
    if (query.dueTo) {
        request = request.lte("due_at", query.dueTo);
    }

    const { data, error, count } = await request;

    if (error) {
        throw new Error("TASK_LIST_FAILED");
    }

    return { data: data ?? [], totalItems: count ?? 0 };
}

/**
 * Creates a Task after the database enforces owner and foreign-key integrity.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {TaskCreateInput} input - Validated Task input.
 * @returns {Promise<unknown>} Created Task row.
 */
export async function insertTask(ownerId: string, input: TaskCreateInput) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
        .from("tasks")
        .insert({
            owner_id: ownerId,
            title: input.title,
            description: input.description,
            status: input.status ?? "inbox",
            priority: input.priority ?? "normal",
            life_area_id: input.lifeAreaId,
            scheduled_at: input.scheduledAt,
            due_at: input.dueAt,
            estimated_minutes: input.estimatedMinutes,
            source_context: input.sourceContext
        })
        .select("*")
        .single();

    if (error) {
        throw new Error(error.code === "23503" ? "OWNERSHIP_REFERENCE_INVALID" : "TASK_CREATE_FAILED");
    }

    return data;
}

/**
 * Returns one active Task owned by the authenticated user.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {string} taskId - Task identifier.
 * @returns {Promise<unknown>} The owner-scoped Task row.
 */
export async function getTask(ownerId: string, taskId: string) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("id", taskId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .single();

    if (error) {
        throw new Error(error.code === "PGRST116" ? "TASK_NOT_FOUND" : "TASK_READ_FAILED");
    }

    return data;
}

/**
 * Updates an owner-scoped Task with an allowlisted partial payload.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {string} taskId - Task identifier.
 * @param {TaskUpdateInput} input - Validated partial update.
 * @returns {Promise<unknown>} Updated Task row.
 */
export function buildTaskUpdate(input: TaskUpdateInput, now: string) {
    return {
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.description === undefined ? {} : { description: input.description }),
        ...(input.status === undefined ? {} : { status: input.status }),
        ...(input.priority === undefined ? {} : { priority: input.priority }),
        ...(input.lifeAreaId === undefined ? {} : { life_area_id: input.lifeAreaId }),
        ...(input.scheduledAt === undefined ? {} : { scheduled_at: input.scheduledAt }),
        ...(input.dueAt === undefined ? {} : { due_at: input.dueAt }),
        ...(input.estimatedMinutes === undefined ? {} : { estimated_minutes: input.estimatedMinutes }),
        ...(input.completedAt === undefined ? {} : { completed_at: input.completedAt }),
        ...(input.status === "done" && input.completedAt === undefined ? { completed_at: now } : {})
    };
}

export async function updateTask(ownerId: string, taskId: string, input: TaskUpdateInput) {
    const supabase = await createSupabaseServerClient();
    const update = buildTaskUpdate(input, new Date().toISOString());
    const { data, error } = await supabase
        .from("tasks")
        .update(update)
        .eq("id", taskId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .select("*")
        .single();

    if (error) {
        throw new Error(error.code === "PGRST116" ? "TASK_NOT_FOUND" : "TASK_UPDATE_FAILED");
    }

    return data;
}

/**
 * Soft-deletes an owner-scoped Task.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {string} taskId - Task identifier.
 * @returns {Promise<void>} Resolves after the Task is hidden from active lists.
 */
export async function deleteTask(ownerId: string, taskId: string): Promise<void> {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
        .from("tasks")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", taskId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null);

    if (error) {
        throw new Error("TASK_DELETE_FAILED");
    }
}
