import type { TodayQuery } from "@omnis/api-contracts/today";

import { createSupabaseServerClient } from "../supabase/server";
import { buildTodayModel, localDateForInstant, localDayRange } from "./domain";

/** Loads the authenticated owner's read-only Today model with bounded queries. */
export async function getToday(query: TodayQuery, now = new Date()) {
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) throw new Error("UNAUTHENTICATED");
    const ownerId = authData.user.id;
    const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("timezone")
        .eq("id", ownerId)
        .single();
    if (profileError || !profile) throw new Error("PROFILE_READ_FAILED");
    const timezone = profile.timezone;
    const date = query.date ?? localDateForInstant(now.toISOString(), timezone);
    const range = localDayRange(date, timezone);
    const [eventsResult, tasksResult, overdueResult, importantResult, inboxResult, projectsResult] = await Promise.all([
        supabase
            .from("events")
            .select("id,title,start_at,end_at")
            .eq("owner_id", ownerId)
            .is("deleted_at", null)
            .lt("start_at", range.to)
            .gt("end_at", range.from)
            .order("start_at", { ascending: true })
            .limit(query.agendaLimit),
        supabase
            .from("tasks")
            .select("id,title,status,priority,scheduled_at,due_at")
            .eq("owner_id", ownerId)
            .is("deleted_at", null)
            .gte("scheduled_at", range.from)
            .lt("scheduled_at", range.to)
            .order("scheduled_at", { ascending: true })
            .limit(query.agendaLimit),
        supabase
            .from("tasks")
            .select("id,title,status,priority,scheduled_at,due_at")
            .eq("owner_id", ownerId)
            .is("deleted_at", null)
            .lt("due_at", now.toISOString())
            .not("status", "in", "(done,cancelled)")
            .order("due_at", { ascending: true })
            .limit(query.overdueLimit),
        supabase
            .from("tasks")
            .select("id,title,status,priority,scheduled_at,due_at")
            .eq("owner_id", ownerId)
            .is("deleted_at", null)
            .eq("priority", "high")
            .is("scheduled_at", null)
            .not("status", "in", "(done,cancelled)")
            .order("due_at", { ascending: true, nullsFirst: false })
            .limit(query.importantLimit),
        supabase
            .from("tasks")
            .select("id", { count: "exact", head: true })
            .eq("owner_id", ownerId)
            .eq("status", "inbox")
            .is("deleted_at", null),
        supabase
            .from("projects")
            .select("id", { count: "exact", head: true })
            .eq("owner_id", ownerId)
            .eq("status", "active")
            .is("deleted_at", null)
    ]);
    if (
        [eventsResult, tasksResult, overdueResult, importantResult, inboxResult, projectsResult].some(
            (result) => result.error
        )
    ) {
        throw new Error("TODAY_READ_FAILED");
    }
    const model = buildTodayModel(
        eventsResult.data ?? [],
        [...(tasksResult.data ?? []), ...(overdueResult.data ?? []), ...(importantResult.data ?? [])].filter(
            (task, index, all) => all.findIndex((candidate) => candidate.id === task.id) === index
        ),
        now.toISOString(),
        timezone,
        date
    );
    return {
        ...model,
        inboxCount: inboxResult.count ?? 0,
        activeProjectCount: projectsResult.count ?? 0
    };
}
