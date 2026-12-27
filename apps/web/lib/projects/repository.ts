import type { ProjectCreateInput, ProjectListQuery, ProjectUpdateInput } from "@omnis/api-contracts/project";

import { createSupabaseServerClient } from "../supabase/server";

/**
 * Lists owner-scoped active Projects with derived Task progress.
 *
 * @param {ProjectListQuery} query - Validated filters and pagination.
 * @returns {Promise<{ data: unknown[]; totalItems: number }>} Project rows with progress.
 */
export async function listProjects(query: ProjectListQuery) {
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) throw new Error("UNAUTHENTICATED");

    const from = (query.page - 1) * query.pageSize;
    const to = from + query.pageSize - 1;
    let request = supabase
        .from("projects")
        .select("*, tasks(id, status)", { count: "exact" })
        .eq("owner_id", authData.user.id)
        .is("deleted_at", null)
        .range(from, to)
        .order("created_at", { ascending: false });
    if (query.status) request = request.eq("status", query.status);
    if (query.lifeAreaId) request = request.eq("life_area_id", query.lifeAreaId);
    if (query.search) request = request.ilike("name", `%${query.search}%`);

    const { data, error, count } = await request;
    if (error) throw new Error("PROJECT_LIST_FAILED");

    return { data: data ?? [], totalItems: count ?? 0 };
}

/**
 * Creates an owner-scoped Project after database FK validation.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {ProjectCreateInput} input - Validated Project input.
 * @returns {Promise<unknown>} Created Project.
 */
export async function insertProject(ownerId: string, input: ProjectCreateInput) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
        .from("projects")
        .insert({
            owner_id: ownerId,
            name: input.name,
            summary: input.summary,
            life_area_id: input.lifeAreaId,
            status: input.status ?? "planned",
            target_date: input.targetDate,
            work_context: input.workContext
        })
        .select("*")
        .single();
    if (error) throw new Error(error.code === "23503" ? "OWNERSHIP_REFERENCE_INVALID" : "PROJECT_CREATE_FAILED");
    return data;
}

/**
 * Returns one Project with its Tasks for the owner.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {string} projectId - Project ID.
 * @returns {Promise<unknown>} Project detail.
 */
export async function getProject(ownerId: string, projectId: string) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
        .from("projects")
        .select("*, tasks(*)")
        .eq("id", projectId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .single();
    if (error) throw new Error(error.code === "PGRST116" ? "PROJECT_NOT_FOUND" : "PROJECT_READ_FAILED");
    return data;
}

/**
 * Updates an owner-scoped Project.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {string} projectId - Project ID.
 * @param {ProjectUpdateInput} input - Validated partial update.
 * @returns {Promise<unknown>} Updated Project.
 */
export async function updateProject(ownerId: string, projectId: string, input: ProjectUpdateInput) {
    const supabase = await createSupabaseServerClient();
    const update = {
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.summary === undefined ? {} : { summary: input.summary }),
        ...(input.lifeAreaId === undefined ? {} : { life_area_id: input.lifeAreaId }),
        ...(input.status === undefined ? {} : { status: input.status }),
        ...(input.targetDate === undefined ? {} : { target_date: input.targetDate }),
        ...(input.workContext === undefined ? {} : { work_context: input.workContext })
    };
    const { data, error } = await supabase
        .from("projects")
        .update(update)
        .eq("id", projectId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .select("*")
        .single();
    if (error) throw new Error(error.code === "PGRST116" ? "PROJECT_NOT_FOUND" : "PROJECT_UPDATE_FAILED");
    return data;
}

/**
 * Soft-deletes a Project and detaches its Tasks in one owner-scoped operation.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {string} projectId - Project ID.
 * @returns {Promise<void>} Resolves after detach and soft delete complete.
 */
export async function detachAndDeleteProject(ownerId: string, projectId: string): Promise<void> {
    const supabase = await createSupabaseServerClient();
    const { error: detachError } = await supabase
        .from("tasks")
        .update({ project_id: null })
        .eq("owner_id", ownerId)
        .eq("project_id", projectId)
        .is("deleted_at", null);
    if (detachError) throw new Error("PROJECT_DETACH_FAILED");
    const { error: deleteError } = await supabase
        .from("projects")
        .update({ deleted_at: new Date().toISOString() })
        .eq("owner_id", ownerId)
        .eq("id", projectId)
        .is("deleted_at", null);
    if (deleteError) throw new Error("PROJECT_DELETE_FAILED");
}
