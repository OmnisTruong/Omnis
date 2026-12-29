import type { SearchQuery, SearchResultType } from "@omnis/api-contracts/search";

import { createSupabaseServerClient } from "../supabase/server";
import { rankSearchResults, type SearchRecord } from "./domain";

const SOURCE_LIMIT = 100;

type Row = Record<string, unknown>;

/** Searches active owner records with bounded database requests and stable navigation targets. */
export async function searchRecords(query: SearchQuery) {
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) throw new Error("UNAUTHENTICATED");

    const types = query.type ? [query.type] : (["task", "project", "event", "note"] as const);
    const results = await Promise.all(types.map((type) => searchSource(supabase, authData.user.id, query, type)));
    const ranked = rankSearchResults(query.q, results.flat());
    const from = (query.page - 1) * query.pageSize;

    return { data: ranked.slice(from, from + query.pageSize), totalItems: ranked.length };
}

async function searchSource(
    supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
    ownerId: string,
    query: SearchQuery,
    type: SearchResultType
): Promise<SearchRecord[]> {
    if (type === "task") {
        let request = supabase
            .from("tasks")
            .select("id,title,description,status,life_area_id,scheduled_at,due_at")
            .eq("owner_id", ownerId)
            .is("deleted_at", null)
            .or(`title.ilike.%${query.q}%,description.ilike.%${query.q}%`)
            .limit(SOURCE_LIMIT);
        if (query.lifeAreaId) request = request.eq("life_area_id", query.lifeAreaId);
        if (query.status) request = request.eq("status", query.status);
        if (query.from) request = request.gte("due_at", `${query.from}T00:00:00.000Z`);
        if (query.to) request = request.lte("due_at", `${query.to}T23:59:59.999Z`);
        const { data, error } = await request;
        if (error) throw new Error("SEARCH_FAILED");
        return (data ?? []).map((row) => toRecord(row, "task"));
    }

    if (type === "project") {
        let request = supabase
            .from("projects")
            .select("id,name,summary,status,life_area_id,target_date")
            .eq("owner_id", ownerId)
            .is("deleted_at", null)
            .or(`name.ilike.%${query.q}%,summary.ilike.%${query.q}%`)
            .limit(SOURCE_LIMIT);
        if (query.lifeAreaId) request = request.eq("life_area_id", query.lifeAreaId);
        if (query.status) request = request.eq("status", query.status);
        if (query.from) request = request.gte("target_date", query.from);
        if (query.to) request = request.lte("target_date", query.to);
        const { data, error } = await request;
        if (error) throw new Error("SEARCH_FAILED");
        return (data ?? []).map((row) => toRecord(row, "project"));
    }

    if (type === "event") {
        let request = supabase
            .from("events")
            .select("id,title,description,life_area_id,start_at")
            .eq("owner_id", ownerId)
            .is("deleted_at", null)
            .or(`title.ilike.%${query.q}%,description.ilike.%${query.q}%`)
            .limit(SOURCE_LIMIT);
        if (query.lifeAreaId) request = request.eq("life_area_id", query.lifeAreaId);
        if (query.from) request = request.gte("start_at", `${query.from}T00:00:00.000Z`);
        if (query.to) request = request.lte("start_at", `${query.to}T23:59:59.999Z`);
        const { data, error } = await request;
        if (error) throw new Error("SEARCH_FAILED");
        return (data ?? []).map((row) => toRecord(row, "event"));
    }

    let request = supabase
        .from("notes")
        .select("id,title,body_markdown,life_area_id,updated_at")
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .or(`title.ilike.%${query.q}%,body_markdown.ilike.%${query.q}%`)
        .limit(SOURCE_LIMIT);
    if (query.lifeAreaId) request = request.eq("life_area_id", query.lifeAreaId);
    if (query.from) request = request.gte("updated_at", `${query.from}T00:00:00.000Z`);
    if (query.to) request = request.lte("updated_at", `${query.to}T23:59:59.999Z`);
    const { data, error } = await request;
    if (error) throw new Error("SEARCH_FAILED");
    return (data ?? []).map((row) => toRecord(row, "note"));
}

function toRecord(row: Row, type: SearchResultType): SearchRecord {
    const title = String(row.title ?? row.name ?? "Untitled");
    const body = String(row.description ?? row.summary ?? row.body_markdown ?? "");
    const id = String(row.id);
    return {
        area: typeof row.life_area_id === "string" ? row.life_area_id : null,
        date: typeof row.target_date === "string" ? row.target_date : typeof row.start_at === "string" ? row.start_at : null,
        href: type === "task" ? `/tasks?task=${id}` : type === "project" ? `/projects?project=${id}` : type === "event" ? `/calendar?event=${id}` : `/knowledge?note=${id}`,
        id,
        snippet: body.slice(0, 180),
        status: typeof row.status === "string" ? row.status : null,
        title,
        type
    };
}
