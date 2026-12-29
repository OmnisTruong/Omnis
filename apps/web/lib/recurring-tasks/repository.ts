import type {
    RecurringTaskCreateInput,
    RecurringTaskGenerateInput,
    RecurringTaskOccurrenceUpdateInput
} from "@omnis/api-contracts/recurring-task";
import type { TaskCreateInput } from "@omnis/api-contracts/task";

import { createSupabaseServerClient } from "../supabase/server";
import { generateOccurrenceCandidates, type RecurringTaskSeries } from "./domain";

/**
 * Creates an owner-scoped recurrence series.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {RecurringTaskCreateInput} input - Validated series data.
 * @returns {Promise<Record<string, unknown>>} Stored series row.
 */
export async function createRecurringTaskSeries(ownerId: string, input: RecurringTaskCreateInput) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("recurring_task_series").insert({
        owner_id: ownerId,
        title: input.title,
        description: input.description ?? null,
        rule_kind: input.rule.kind,
        interval: "interval" in input.rule ? input.rule.interval : 1,
        weekdays: input.rule.kind === "weekdays" ? input.rule.weekdays : null,
        start_on: input.startOn,
        end_on: input.endOn ?? null,
        local_time: input.localTime,
        timezone: input.timezone
    }).select("*").single();

    if (error || !data) {
        throw new Error("RECURRING_SERIES_CREATE_FAILED");
    }
    return data;
}

/**
 * Lists a bounded set of owner-scoped recurrence series.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @returns {Promise<RecurringTaskSeries[]>} Series visible to the owner.
 */
export async function listRecurringTaskSeries(ownerId: string): Promise<RecurringTaskSeries[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("recurring_task_series")
        .select("*")
        .eq("owner_id", ownerId)
        .order("created_at", { ascending: false })
        .range(0, 99);
    if (error) {
        throw new Error("RECURRING_SERIES_LIST_FAILED");
    }
    return (data ?? []).map(mapSeries);
}

/**
 * Updates only future recurrence generation settings.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {string} id - Series identifier.
 * @param {RecurringTaskCreateInput} input - Replacement series values.
 * @returns {Promise<Record<string, unknown>>} Updated series row.
 */
export async function updateRecurringTaskSeries(ownerId: string, id: string, input: RecurringTaskCreateInput) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("recurring_task_series").update({
        title: input.title,
        description: input.description ?? null,
        rule_kind: input.rule.kind,
        interval: "interval" in input.rule ? input.rule.interval : 1,
        weekdays: input.rule.kind === "weekdays" ? input.rule.weekdays : null,
        start_on: input.startOn,
        end_on: input.endOn ?? null,
        local_time: input.localTime,
        timezone: input.timezone
    }).eq("id", id).eq("owner_id", ownerId).eq("is_active", true).select("*").single();
    if (error || !data) {
        throw new Error(error?.code === "PGRST116" ? "SERIES_NOT_FOUND" : "RECURRING_SERIES_UPDATE_FAILED");
    }
    return data;
}

/**
 * Materializes missing occurrence ledger entries and regular Task rows.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {string} id - Series identifier.
 * @param {RecurringTaskGenerateInput} range - Validated bounded date range.
 * @returns {Promise<Record<string, unknown>[]>} Occurrence rows processed in the range.
 */
export async function generateRecurringTaskOccurrences(ownerId: string, id: string, range: RecurringTaskGenerateInput) {
    const supabase = await createSupabaseServerClient();
    const { data: row, error } = await supabase.from("recurring_task_series")
        .select("*").eq("id", id).eq("owner_id", ownerId).single();
    if (error || !row) {
        throw new Error("SERIES_NOT_FOUND");
    }
    if (!row.is_active) {
        throw new Error("SERIES_INACTIVE");
    }

    const series = mapSeries(row);
    const candidates = generateOccurrenceCandidates(series, range.from, range.to);
    const processed = [];
    for (const candidate of candidates) {
        const inserted = await supabase.from("recurring_task_occurrences").upsert({
            owner_id: ownerId,
            series_id: id,
            occurrence_key: candidate.occurrenceKey,
            local_date: candidate.localDate,
            local_time: candidate.localTime,
            scheduled_at: candidate.scheduledAt,
            status: candidate.status === "skipped" ? "skipped" : "pending"
        }, { onConflict: "series_id,occurrence_key", ignoreDuplicates: true }).select("*").single();

        let occurrence = inserted.data;
        if (inserted.error || !occurrence) {
            const existing = await supabase.from("recurring_task_occurrences").select("*")
                .eq("owner_id", ownerId).eq("series_id", id).eq("occurrence_key", candidate.occurrenceKey).single();
            if (existing.error || !existing.data) {
                throw new Error("OCCURRENCE_LEDGER_FAILED");
            }
            occurrence = existing.data;
        }
        if (occurrence.status === "pending" && candidate.status === "scheduled") {
            const taskInput: TaskCreateInput = {
                title: series.title,
                description: typeof row.description === "string" ? row.description : undefined,
                status: "todo",
                scheduledAt: candidate.scheduledAt ?? undefined,
                sourceContext: { recurringTaskSeriesId: id, recurringTaskOccurrenceId: occurrence.id }
            };
            const { data: task, error: taskError } = await supabase.from("tasks").insert({
                owner_id: ownerId,
                title: taskInput.title,
                description: taskInput.description,
                status: taskInput.status,
                priority: "normal",
                scheduled_at: taskInput.scheduledAt,
                source_context: taskInput.sourceContext
            }).select("*").single();
            if (taskError || !task) {
                throw new Error("TASK_CREATE_FAILED");
            }
            const { data: updated, error: updateError } = await supabase.from("recurring_task_occurrences")
                .update({ task_id: task.id, status: "generated" })
                .eq("owner_id", ownerId).eq("id", occurrence.id).eq("status", "pending").select("*").single();
            if (updateError || !updated) {
                throw new Error("OCCURRENCE_FINALIZE_FAILED");
            }
            occurrence = updated;
        }
        processed.push(occurrence);
    }
    return processed;
}

/**
 * Deactivates one owner-owned recurrence series without removing its history.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {string} id - Series identifier.
 * @returns {Promise<void>} Resolves after future generation is stopped.
 */
export async function cancelRecurringTaskSeries(ownerId: string, id: string): Promise<void> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("recurring_task_series").update({ is_active: false })
        .eq("owner_id", ownerId).eq("id", id).eq("is_active", true).select("id").single();
    if (error || !data) {
        throw new Error("SERIES_NOT_FOUND");
    }
}

/**
 * Edits the Task linked to one occurrence and records the override.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {string} occurrenceId - Occurrence identifier.
 * @param {RecurringTaskOccurrenceUpdateInput} input - Validated occurrence-only change.
 * @returns {Promise<Record<string, unknown>>} Updated occurrence row.
 */
export async function updateRecurringTaskOccurrence(ownerId: string, occurrenceId: string, input: RecurringTaskOccurrenceUpdateInput) {
    const supabase = await createSupabaseServerClient();
    const { data: occurrence, error } = await supabase.from("recurring_task_occurrences").select("*")
        .eq("owner_id", ownerId).eq("id", occurrenceId).eq("status", "generated").single();
    if (error || !occurrence?.task_id) {
        throw new Error("OCCURRENCE_NOT_FOUND");
    }
    const taskUpdate = {
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.description === undefined ? {} : { description: input.description }),
        ...(input.scheduledAt === undefined ? {} : { scheduled_at: input.scheduledAt }),
        ...(input.dueAt === undefined ? {} : { due_at: input.dueAt }),
        ...(input.status === undefined ? {} : { status: input.status, completed_at: input.status === "done" ? new Date().toISOString() : null })
    };
    const { data: task, error: taskError } = await supabase.from("tasks").update(taskUpdate)
        .eq("owner_id", ownerId).eq("id", occurrence.task_id).is("deleted_at", null).select("id").single();
    if (taskError || !task) {
        throw new Error("OCCURRENCE_NOT_FOUND");
    }
    const { data, error: updateError } = await supabase.from("recurring_task_occurrences")
        .update({ override: input }).eq("owner_id", ownerId).eq("id", occurrenceId).select("*").single();
    if (updateError || !data) {
        throw new Error("OCCURRENCE_UPDATE_FAILED");
    }
    return data;
}

/**
 * Cancels one occurrence and soft-deletes its Task.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {string} occurrenceId - Occurrence identifier.
 * @returns {Promise<void>} Resolves after the occurrence is cancelled.
 */
export async function cancelRecurringTaskOccurrence(ownerId: string, occurrenceId: string): Promise<void> {
    const supabase = await createSupabaseServerClient();
    const { data: occurrence, error } = await supabase.from("recurring_task_occurrences").select("*")
        .eq("owner_id", ownerId).eq("id", occurrenceId).eq("status", "generated").single();
    if (error || !occurrence) {
        throw new Error("OCCURRENCE_NOT_FOUND");
    }
    if (occurrence.task_id) {
        const { error: taskError } = await supabase.from("tasks").update({ deleted_at: new Date().toISOString(), status: "cancelled" })
            .eq("owner_id", ownerId).eq("id", occurrence.task_id).is("deleted_at", null);
        if (taskError) {
            throw new Error("OCCURRENCE_CANCEL_FAILED");
        }
    }
    const { data: cancelled, error: updateError } = await supabase.from("recurring_task_occurrences").update({ status: "cancelled", cancelled_at: new Date().toISOString() })
        .eq("owner_id", ownerId).eq("id", occurrenceId).eq("status", "generated").select("id").single();
    if (updateError || !cancelled) {
        throw new Error("OCCURRENCE_CANCEL_FAILED");
    }
}

function mapSeries(row: Record<string, unknown>): RecurringTaskSeries {
    const kind = row.rule_kind;
    const rule = kind === "weekdays"
        ? { kind, weekdays: Array.isArray(row.weekdays) ? row.weekdays.map(Number) : [] }
        : kind === "monthly"
          ? { kind }
          : { kind, interval: Number(row.interval) };
    return {
        id: String(row.id),
        ownerId: String(row.owner_id),
        title: String(row.title),
        rule: rule as RecurringTaskSeries["rule"],
        startOn: String(row.start_on),
        ...(typeof row.end_on === "string" ? { endOn: row.end_on } : {}),
        localTime: String(row.local_time).slice(0, 5),
        timezone: String(row.timezone)
    };
}
