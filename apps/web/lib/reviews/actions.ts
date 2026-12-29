import type { ReviewRescheduleInput, ReviewTomorrowInput } from "@omnis/api-contracts/review";

import { createSupabaseServerClient } from "../supabase/server";
import { localDateForInstant } from "../today/domain";
import { rescheduleReviewTask } from "./repository";

/** Converts a confirmed local review target into an instant and updates only scheduled_at. */
export async function applyReviewReschedule(ownerId: string, input: ReviewRescheduleInput, timezone: string) {
    const scheduledAt = localDateTimeToInstant(input.targetDate, input.localTime ?? "09:00", timezone);
    return rescheduleReviewTask(ownerId, input.taskId, scheduledAt);
}

/** Moves one confirmed open Task to the next local date while preserving its local time when possible. */
export async function applyReviewTomorrow(
    ownerId: string,
    input: ReviewTomorrowInput,
    timezone: string,
    now = new Date()
) {
    const supabase = await createSupabaseServerClient();
    const { data: task, error } = await supabase
        .from("tasks")
        .select("id,status,scheduled_at")
        .eq("id", input.taskId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .single();
    if (error || !task) throw new Error("TASK_NOT_FOUND");
    if (["done", "cancelled"].includes(task.status)) throw new Error("TASK_NOT_RESCHEDULABLE");
    const localDate = localDateForInstant(now.toISOString(), timezone);
    const next = new Date(`${localDate}T12:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    const targetDate = next.toISOString().slice(0, 10);
    const localTime =
        input.localTime ??
        (task.scheduled_at
            ? new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: timezone }).format(
                  new Date(task.scheduled_at)
              )
            : undefined);
    if (!localTime) throw new Error("LOCAL_TIME_REQUIRED");
    return rescheduleReviewTask(ownerId, input.taskId, localDateTimeToInstant(targetDate, localTime, timezone));
}

function localDateTimeToInstant(date: string, time: string, timezone: string) {
    const guess = new Date(`${date}T${time}:00Z`);
    for (let offsetMinutes = -1_440; offsetMinutes <= 1_440; offsetMinutes += 1) {
        const candidate = new Date(guess.getTime() + offsetMinutes * 60_000);
        const parts = new Intl.DateTimeFormat("en-CA", {
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            month: "2-digit",
            second: "2-digit",
            timeZone: timezone,
            year: "numeric"
        }).formatToParts(candidate);
        const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
        if (
            `${values.year}-${values.month}-${values.day}` === date &&
            `${values.hour === "24" ? "00" : values.hour}:${values.minute}:${values.second}` === `${time}:00`
        ) {
            return candidate.toISOString();
        }
    }
    throw new Error("INVALID_RESCHEDULE_TIME");
}
