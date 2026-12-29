import type { ReviewQuery } from "@omnis/api-contracts/review";

import { createSupabaseServerClient } from "../supabase/server";
import { localDateForInstant, localDayRange } from "../today/domain";
import { classifyReviewTasks, groupLifeAreaActivity, localWeekRange, type ReviewTaskRecord } from "./domain";

const taskFields = "id,title,status,priority,scheduled_at,due_at,completed_at,life_area_id,life_areas(name)";

/** Loads the authenticated owner's daily review read model without mutation. */
export async function getDailyReview(query: ReviewQuery, now = new Date()) {
    const supabase = await createSupabaseServerClient();
    const { ownerId, timezone, weekStartDay } = await getProfileContext(supabase, now);
    const date = query.date ?? localDateForInstant(now.toISOString(), timezone);
    const range = localDayRange(date, timezone);
    const { data, error } = await supabase
        .from("tasks")
        .select(taskFields)
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .or(`completed_at.gte.${range.from},scheduled_at.gte.${range.from},due_at.gte.${range.from}`)
        .order("updated_at", { ascending: false })
        .limit(query.taskLimit * 4);
    if (error) throw new Error("REVIEW_READ_FAILED");
    const tasks = normalizeTasks(data ?? []);
    const classified = classifyReviewTasks(tasks, range, now.toISOString());
    return {
        range: { startDate: date, endDate: nextDate(date), timezone, weekStartDay },
        completed: classified.completed.slice(0, query.taskLimit),
        open: classified.open.slice(0, query.taskLimit),
        overdue: classified.overdue.slice(0, query.taskLimit),
        rescheduleCandidates: classified.rescheduleCandidates.slice(0, query.taskLimit)
    };
}

/** Loads the authenticated owner's weekly review read model without mutation. */
export async function getWeeklyReview(query: ReviewQuery, now = new Date()) {
    const supabase = await createSupabaseServerClient();
    const { ownerId, timezone, weekStartDay } = await getProfileContext(supabase, now);
    const anchor = query.date ?? localDateForInstant(now.toISOString(), timezone);
    const week = localWeekRange(anchor, timezone, weekStartDay);
    const [tasksResult, projectsResult] = await Promise.all([
        supabase
            .from("tasks")
            .select(taskFields)
            .eq("owner_id", ownerId)
            .is("deleted_at", null)
            .or(`completed_at.gte.${week.from},scheduled_at.gte.${week.from},due_at.gte.${week.from}`)
            .order("updated_at", { ascending: false })
            .limit(query.taskLimit * 5),
        supabase
            .from("projects")
            .select("id,name,status,summary,target_date")
            .eq("owner_id", ownerId)
            .eq("status", "active")
            .is("deleted_at", null)
            .order("target_date", { ascending: true, nullsFirst: false })
            .limit(query.projectLimit)
    ]);
    if (tasksResult.error || projectsResult.error) throw new Error("REVIEW_READ_FAILED");
    const tasks = normalizeTasks(tasksResult.data ?? []);
    const completed = tasks.filter(
        (task) => task.completed_at && task.completed_at >= week.from && task.completed_at < week.to
    );
    const open = tasks.filter((task) => !["done", "cancelled"].includes(task.status));
    const overdue = open.filter((task) => task.due_at && Date.parse(task.due_at) < now.getTime());
    const unscheduled = open.filter((task) => !task.scheduled_at);
    return {
        range: { startDate: week.startDate, endDate: week.endDate, timezone, weekStartDay },
        activeProjects: projectsResult.data ?? [],
        overdue: overdue.slice(0, query.taskLimit),
        unscheduled: unscheduled.slice(0, query.taskLimit),
        completed: completed.slice(0, query.taskLimit),
        activityByLifeArea: groupLifeAreaActivity(tasks).slice(0, query.activityLimit)
    };
}

/** Updates only one owned Task scheduled instant after explicit confirmation. */
export async function rescheduleReviewTask(ownerId: string, taskId: string, scheduledAt: string) {
    const supabase = await createSupabaseServerClient();
    const { data: existing, error: readError } = await supabase
        .from("tasks")
        .select("id,status")
        .eq("id", taskId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .single();
    if (readError || !existing) throw new Error("TASK_NOT_FOUND");
    if (["done", "cancelled"].includes(existing.status)) throw new Error("TASK_NOT_RESCHEDULABLE");
    const { data, error } = await supabase
        .from("tasks")
        .update({ scheduled_at: scheduledAt })
        .eq("id", taskId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .select("id,title,status,priority,scheduled_at,due_at,completed_at,life_area_id")
        .single();
    if (error) throw new Error("TASK_RESCHEDULE_FAILED");
    return data;
}

async function getProfileContext(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, _now: Date) {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) throw new Error("UNAUTHENTICATED");
    const { data: profile, error } = await supabase
        .from("profiles")
        .select("timezone,week_start_day")
        .eq("id", authData.user.id)
        .single();
    if (error || !profile) throw new Error("PROFILE_READ_FAILED");
    return { ownerId: authData.user.id, timezone: profile.timezone, weekStartDay: profile.week_start_day };
}

function nextDate(date: string) {
    const result = new Date(`${date}T12:00:00Z`);
    result.setUTCDate(result.getUTCDate() + 1);
    return result.toISOString().slice(0, 10);
}

function normalizeTasks(rows: Array<Record<string, unknown>>): ReviewTaskRecord[] {
    return rows.map((row) => {
        const area = row.life_areas as { name?: string } | null;
        return {
            completed_at: row.completed_at as string | null,
            due_at: row.due_at as string | null,
            id: row.id as string,
            life_area_id: row.life_area_id as string | null,
            life_area_name: area?.name ?? null,
            priority: row.priority as string,
            scheduled_at: row.scheduled_at as string | null,
            status: row.status as string,
            title: row.title as string
        };
    });
}
