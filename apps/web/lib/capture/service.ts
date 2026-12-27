import type { CaptureInput } from "@omnis/api-contracts/capture";

import { createSupabaseServerClient } from "../supabase/server";
import { decideIdempotency, hashRequest } from "../tasks/idempotency";
import { insertTask } from "../tasks/repository";

/**
 * Captures one minimum-field record for the authenticated owner.
 *
 * The idempotency row must be claimed by a unique database constraint before this
 * service is used in production; that atomic integration is covered by the migration.
 *
 * @param {string} ownerId - Authenticated owner ID.
 * @param {CaptureInput} input - Validated capture input.
 * @returns {Promise<unknown>} Created or replayed record.
 */
export async function captureRecord(ownerId: string, input: CaptureInput) {
    const supabase = await createSupabaseServerClient();
    const requestHash = hashRequest(input);
    const { data: existing, error: existingError } = await supabase
        .from("request_idempotency_keys")
        .select("request_hash, state, response_body, response_status")
        .eq("owner_id", ownerId)
        .eq("key", input.idempotencyKey)
        .maybeSingle();

    if (existingError) {
        throw new Error("IDEMPOTENCY_LOOKUP_FAILED");
    }

    if (existing) {
        const decision = decideIdempotency(
            {
                requestHash: existing.request_hash,
                responseBody: existing.response_body,
                responseStatus: existing.response_status,
                state: existing.state
            },
            requestHash
        );

        if (decision.type === "replay") {
            return { replay: true, responseBody: decision.responseBody, responseStatus: decision.responseStatus };
        }

        if (decision.type === "reject") {
            throw new Error(decision.reason === "KEY_REUSED" ? "IDEMPOTENCY_KEY_REUSED" : "IDEMPOTENCY_IN_FLIGHT");
        }
    } else {
        const { error: claimError } = await supabase.from("request_idempotency_keys").insert({
            owner_id: ownerId,
            key: input.idempotencyKey,
            request_hash: requestHash,
            state: "in_progress"
        });

        if (claimError) {
            throw new Error("IDEMPOTENCY_CLAIM_FAILED");
        }
    }

    const data =
        input.type === "task" ? await insertTask(ownerId, input) : await insertNonTaskRecord(supabase, ownerId, input);

    await supabase
        .from("request_idempotency_keys")
        .update({ response_body: data, response_status: 201, state: "succeeded" })
        .eq("owner_id", ownerId)
        .eq("key", input.idempotencyKey);

    return { replay: false, responseBody: data, responseStatus: 201 };
}

async function insertNonTaskRecord(
    supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
    ownerId: string,
    input: Exclude<CaptureInput, { type: "task" }>
) {
    if (input.type === "note") {
        const { data, error } = await supabase
            .from("notes")
            .insert({
                owner_id: ownerId,
                title: input.title,
                body_markdown: input.body,
                life_area_id: input.lifeAreaId,
                source_context: input.sourceContext
            })
            .select("*")
            .single();
        if (error) {
            throw new Error("NOTE_CREATE_FAILED");
        }
        return data;
    }

    if (input.type === "event") {
        const { data, error } = await supabase
            .from("events")
            .insert({
                owner_id: ownerId,
                title: input.title,
                start_at: input.startAt,
                end_at: input.endAt,
                life_area_id: input.lifeAreaId,
                source_context: input.sourceContext
            })
            .select("*")
            .single();
        if (error) {
            throw new Error("EVENT_CREATE_FAILED");
        }
        return data;
    }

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
    if (error) {
        throw new Error("REMINDER_CREATE_FAILED");
    }
    return data;
}
