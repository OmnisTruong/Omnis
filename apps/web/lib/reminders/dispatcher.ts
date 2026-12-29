import { createSupabaseAdminClient } from "../supabase/admin";
import { isRetryableProviderError, type NotificationProvider } from "../notifications/provider";
import { canRetryDelivery, reminderOccurrenceKey, retryDelayMs } from "./domain";

const BATCH_SIZE = 50;
const LEASE_MS = 5 * 60_000;

/** Claims and dispatches a bounded batch of due one-time reminders. */
export async function dispatchDueReminders(provider: NotificationProvider, now = new Date()) {
    const supabase = createSupabaseAdminClient();
    const nowIso = now.toISOString();
    const leaseUntil = new Date(now.getTime() + LEASE_MS).toISOString();
    const { data: reminders, error } = await supabase
        .from("reminders")
        .select("id, owner_id, message, remind_at")
        .eq("status", "scheduled")
        .lte("remind_at", nowIso)
        .order("remind_at", { ascending: true })
        .limit(BATCH_SIZE);
    if (error) throw new Error("REMINDER_DISPATCH_READ_FAILED");

    let sent = 0;
    let failed = 0;
    for (const reminder of reminders ?? []) {
        const occurrenceKey = reminderOccurrenceKey(reminder.id, reminder.remind_at);
        const { data: existingDelivery, error: existingError } = await supabase
            .from("notification_deliveries")
            .select("*")
            .eq("reminder_id", reminder.id)
            .eq("occurrence_key", occurrenceKey)
            .eq("channel", "in_app")
            .maybeSingle();
        if (existingError) continue;
        const { data: delivery, error: claimError } = existingDelivery
            ? { data: existingDelivery, error: null }
            : await supabase
                  .from("notification_deliveries")
                  .insert({
                      owner_id: reminder.owner_id,
                      reminder_id: reminder.id,
                      channel: "in_app",
                      occurrence_key: occurrenceKey,
                      state: "processing",
                      lease_until: leaseUntil
                  })
                  .select("*")
                  .single();
        if (claimError && claimError.code === "23505") continue;
        if (claimError || !delivery) continue;
        if (delivery.state === "sent") continue;
        if (delivery.state === "processing" && delivery.lease_until && delivery.lease_until > nowIso) continue;
        if (delivery.state === "retryable_failed" && delivery.next_attempt_at && delivery.next_attempt_at > nowIso)
            continue;
        try {
            const { data: token } = await supabase
                .from("device_push_tokens")
                .select("expo_push_token")
                .eq("owner_id", reminder.owner_id)
                .eq("enabled", true)
                .order("updated_at", { ascending: false })
                .limit(1)
                .maybeSingle();
            await provider.send({
                body: reminder.message,
                deliveryId: delivery.id,
                ownerId: reminder.owner_id,
                pushToken: token?.expo_push_token,
                title: "Reminder"
            });
            await supabase
                .from("notification_deliveries")
                .update({ state: "sent", sent_at: nowIso, provider_message_id: delivery.id, lease_until: null })
                .eq("id", delivery.id);
            await supabase
                .from("reminders")
                .update({ status: "fired", completed_at: nowIso })
                .eq("id", reminder.id)
                .eq("status", "scheduled");
            sent += 1;
        } catch (providerError) {
            const retryable = isRetryableProviderError(providerError);
            const nextAttempt = delivery.attempt_count + 1;
            const canRetry = retryable && canRetryDelivery("processing", delivery.attempt_count);
            await supabase
                .from("notification_deliveries")
                .update({
                    attempt_count: nextAttempt,
                    last_error:
                        providerError instanceof Error ? providerError.message.slice(0, 500) : "PROVIDER_FAILED",
                    next_attempt_at: canRetry
                        ? new Date(now.getTime() + retryDelayMs(nextAttempt)).toISOString()
                        : null,
                    lease_until: null,
                    state: canRetry ? "retryable_failed" : "permanent_failed"
                })
                .eq("id", delivery.id);
            await supabase.from("notifications").insert({
                owner_id: reminder.owner_id,
                reminder_id: reminder.id,
                kind: "reminder",
                title: "Reminder",
                body: reminder.message
            });
            failed += 1;
        }
    }
    return { failed, scanned: reminders?.length ?? 0, sent };
}
