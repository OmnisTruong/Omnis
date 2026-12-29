import type { EventCreateInput, EventListQuery, EventUpdateInput } from "@omnis/api-contracts/event";

import { createSupabaseServerClient } from "../supabase/server";
import { buildCalendarTimeline } from "./domain";

async function getOwner() {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw new Error("UNAUTHENTICATED");
    return { supabase, ownerId: data.user.id };
}

export async function listEvents(query: EventListQuery) {
    const { supabase, ownerId } = await getOwner();
    const from = (query.page - 1) * query.pageSize;
    const to = from + query.pageSize - 1;
    let request = supabase
        .from("events")
        .select("*", { count: "exact" })
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .range(from, to)
        .order("start_at", { ascending: true });
    if (query.from) request = request.gt("end_at", query.from);
    if (query.to) request = request.lt("start_at", query.to);
    if (query.lifeAreaId) request = request.eq("life_area_id", query.lifeAreaId);
    if (query.search) request = request.ilike("title", `%${query.search}%`);
    const { data, error, count } = await request;
    if (error) throw new Error("EVENT_LIST_FAILED");
    return { data: data ?? [], totalItems: count ?? 0 };
}

export async function insertEvent(ownerId: string, input: EventCreateInput) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
        .from("events")
        .insert({
            owner_id: ownerId,
            title: input.title,
            start_at: input.startAt,
            end_at: input.endAt,
            location: input.location,
            description: input.description,
            life_area_id: input.lifeAreaId,
            source_context: input.sourceContext
        })
        .select("*")
        .single();
    if (error) throw new Error(error.code === "23503" ? "OWNERSHIP_REFERENCE_INVALID" : "EVENT_CREATE_FAILED");
    return data;
}

export async function getEvent(ownerId: string, eventId: string) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("id", eventId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .single();
    if (error) throw new Error(error.code === "PGRST116" ? "EVENT_NOT_FOUND" : "EVENT_READ_FAILED");
    return data;
}

export async function updateEvent(ownerId: string, eventId: string, input: EventUpdateInput) {
    const supabase = await createSupabaseServerClient();
    const existing = await getEvent(ownerId, eventId);
    const mergedStartAt = input.startAt ?? existing.start_at;
    const mergedEndAt = input.endAt ?? existing.end_at;
    if (Date.parse(mergedEndAt) <= Date.parse(mergedStartAt)) {
        throw new Error("EVENT_INVALID_WINDOW");
    }
    const update = {
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.startAt === undefined ? {} : { start_at: input.startAt }),
        ...(input.endAt === undefined ? {} : { end_at: input.endAt }),
        ...(input.location === undefined ? {} : { location: input.location }),
        ...(input.description === undefined ? {} : { description: input.description }),
        ...(input.lifeAreaId === undefined ? {} : { life_area_id: input.lifeAreaId }),
        ...(input.sourceContext === undefined ? {} : { source_context: input.sourceContext })
    };
    const { data, error } = await supabase
        .from("events")
        .update(update)
        .eq("id", eventId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .select("*")
        .single();
    if (error)
        throw new Error(
            error.code === "PGRST116"
                ? "EVENT_NOT_FOUND"
                : error.code === "23514"
                  ? "EVENT_INVALID_WINDOW"
                  : "EVENT_UPDATE_FAILED"
        );
    return data;
}

export async function deleteEvent(ownerId: string, eventId: string) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
        .from("events")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", eventId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null);
    if (error) throw new Error("EVENT_DELETE_FAILED");
}

export async function getCalendarData(ownerId: string, from: string, to: string, now: string) {
    const supabase = await createSupabaseServerClient();
    const [eventsResult, tasksResult] = await Promise.all([
        supabase
            .from("events")
            .select("id,title,start_at,end_at,location,description,life_area_id")
            .eq("owner_id", ownerId)
            .is("deleted_at", null)
            .lt("start_at", to)
            .gt("end_at", from)
            .order("start_at", { ascending: true }),
        supabase
            .from("tasks")
            .select("id,title,status,scheduled_at,due_at")
            .eq("owner_id", ownerId)
            .is("deleted_at", null)
            .or(`scheduled_at.gte.${from},due_at.lt.${now}`)
            .order("scheduled_at", { ascending: true })
    ]);
    if (eventsResult.error || tasksResult.error) throw new Error("CALENDAR_READ_FAILED");
    return buildCalendarTimeline(
        (eventsResult.data ?? []).map((event) => ({ ...event, type: "event" as const })),
        (tasksResult.data ?? [])
            .filter((task) => task.scheduled_at || task.due_at)
            .map((task) => ({ ...task, type: "task" as const })),
        now
    );
}
