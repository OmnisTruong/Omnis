import { createHash } from "node:crypto";

export type IdempotencyDecision =
    | { type: "claim" }
    | { type: "replay"; responseBody: unknown; responseStatus: number }
    | { type: "reject"; reason: "KEY_REUSED" | "IN_FLIGHT" };

/**
 * Hashes the validated request body so a key cannot be reused for another intent.
 *
 * @param {unknown} input - Parsed request payload.
 * @returns {string} Stable SHA-256 request hash.
 */
export function hashRequest(input: unknown): string {
    return createHash("sha256").update(JSON.stringify(input)).digest("hex");
}

/**
 * Chooses the safe response for an existing idempotency record.
 *
 * @param {{ requestHash: string; state: "in_progress" | "succeeded" | "failed"; responseBody?: unknown; responseStatus?: number }} existing - Existing record.
 * @param {string} requestHash - Hash of the current validated request.
 * @returns {IdempotencyDecision} Claim, replay, or reject decision.
 */
export function decideIdempotency(existing: {
    requestHash: string;
    responseBody?: unknown;
    responseStatus?: number;
    state: "failed" | "in_progress" | "succeeded";
}, requestHash: string): IdempotencyDecision {
    if (existing.requestHash !== requestHash) {
        return { type: "reject", reason: "KEY_REUSED" };
    }

    if (existing.state === "in_progress") {
        return { type: "reject", reason: "IN_FLIGHT" };
    }

    if (existing.state === "succeeded" && existing.responseBody !== undefined && existing.responseStatus !== undefined) {
        return { type: "replay", responseBody: existing.responseBody, responseStatus: existing.responseStatus };
    }

    return { type: "claim" };
}
