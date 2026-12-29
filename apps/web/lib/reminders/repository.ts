import type { ReminderCreateInput, ReminderListQuery, ReminderUpdateInput } from "@omnis/api-contracts/reminder";

import { createSupabaseServerClient } from "../supabase/server";

async function getClientAndOwner() {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw new Error("UNAUTHENTICATED");
    return { ownerId: data.user.id, supabase };
}

async function validateTargetOwner(
    supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
    ownerId: string,
    input: { eventId?: string | null; taskId?: string | null }
) {
    if (input.taskId && input.eventId) throw new Error("REMINDER_MULTIPLE_TARGETS");
    if (input.taskId) {
        const { data, error } = await supabase
            .from("tasks")
            .select("id")
            .eq("id", input.taskId)
            .eq("owner_id", ownerId)
            .is("deleted_at", null)
            .maybeSingle();
        if (error || !data) throw new Error("OWNERSHIP_REFERENCE_INVALID");
    }
    if (input.eventId) {
        const { data, error } = await supabase
            .from("events")
            .select("id")
            .eq("id", input.eventId)
            .eq("owner_id", ownerId)
            .is("deleted_at", null)
            .maybeSingle();
        if (error || !data) throw new Error("OWNERSHIP_REFERENCE_INVALID");
    }
}

/** Lists active reminders owned by the authenticated account. */
export async function listReminders(query: ReminderListQuery) {
    const { ownerId, supabase } = await getClientAndOwner();
    const from = (query.page - 1) * query.pageSize;
    const to = from + query.pageSize - 1;
    let request = supabase
        .from("reminders")
        .select("*", { count: "exact" })
        .eq("owner_id", ownerId)
        .range(from, to)
        .order("remind_at", { ascending: true });
    if (query.status) request = request.eq("status", query.status);
    if (query.from) request = request.gte("remind_at", query.from);
    if (query.to) request = request.lte("remind_at", query.to);
    const { data, error, count } = await request;
    if (error) throw new Error("REMINDER_LIST_FAILED");
    return { data: data ?? [], totalItems: count ?? 0 };
}

/** Creates a reminder after explicit same-owner target validation. */
export async function insertReminder(ownerId: string, input: ReminderCreateInput) {
    const supabase = await createSupabaseServerClient();
    await validateTargetOwner(supabase, ownerId, input);
    const { data, error } = await supabase
        .from("reminders")
        .insert({
            owner_id: ownerId,
            message: input.message,
            remind_at: input.remindAt,
            task_id: input.taskId,
            event_id: input.eventId,
            source_context: input.sourceContext
        })
        .select("*")
        .single();
    if (error) throw new Error(error.code === "23503" ? "OWNERSHIP_REFERENCE_INVALID" : "REMINDER_CREATE_FAILED");
    return data;
}

/** Returns one owner-scoped reminder. */
export async function getReminder(ownerId: string, reminderId: string) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
        .from("reminders")
        .select("*")
        .eq("id", reminderId)
        .eq("owner_id", ownerId)
        .maybeSingle();
    if (error || !data) throw new Error("REMINDER_NOT_FOUND");
    return data;
}

/** Updates an owner-scoped reminder and validates target ownership before mutation. */
export async function updateReminder(ownerId: string, reminderId: string, input: ReminderUpdateInput) {
    const supabase = await createSupabaseServerClient();
    const existing = await getReminder(ownerId, reminderId);
    const target = {
        eventId: input.eventId === undefined ? existing.event_id : input.eventId,
        taskId: input.taskId === undefined ? existing.task_id : input.taskId
    };
    await validateTargetOwner(supabase, ownerId, target);
    if (input.status && existing.status !== "scheduled") throw new Error("REMINDER_NOT_RESCHEDULABLE");
    const update = {
        ...(input.message === undefined ? {} : { message: input.message }),
        ...(input.remindAt === undefined ? {} : { remind_at: input.remindAt }),
        ...(input.status === undefined ? {} : { status: input.status }),
        ...(input.taskId === undefined ? {} : { task_id: input.taskId }),
        ...(input.eventId === undefined ? {} : { event_id: input.eventId }),
        ...(input.status === "cancelled" ? { dismissed_at: new Date().toISOString() } : {})
    };
    const { data, error } = await supabase
        .from("reminders")
        .update(update)
        .eq("id", reminderId)
        .eq("owner_id", ownerId)
        .select("*")
        .single();
    if (error) throw new Error("REMINDER_UPDATE_FAILED");
    return data;
}

/** Cancels a reminder without deleting delivery history. */
export async function cancelReminder(ownerId: string, reminderId: string) {
    return updateReminder(ownerId, reminderId, { status: "cancelled" });
}

/** Registers or replaces an owner's Expo push token without exposing service credentials. */
export async function registerPushToken(ownerId: string, expoPushToken: string) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
        .from("device_push_tokens")
        .upsert(
            { owner_id: ownerId, expo_push_token: expoPushToken, enabled: true },
            { onConflict: "owner_id,expo_push_token" }
        )
        .select("id, expo_push_token, enabled")
        .single();
    if (error) throw new Error("PUSH_TOKEN_REGISTER_FAILED");
    return data;
}

export { getClientAndOwner, validateTargetOwner };
