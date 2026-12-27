import { describe, expect, it } from "vitest";

import { decideIdempotency, hashRequest } from "./idempotency";

describe("Task idempotency", () => {
    it("produces the same hash for the same validated intent", () => {
        expect(hashRequest({ title: "Capture", status: "inbox" })).toBe(hashRequest({ title: "Capture", status: "inbox" }));
    });

    it("rejects a key reused with a different payload", () => {
        const hash = hashRequest({ title: "First" });

        expect(decideIdempotency({ requestHash: hash, state: "succeeded", responseBody: {}, responseStatus: 201 }, hashRequest({ title: "Second" }))).toEqual({ type: "reject", reason: "KEY_REUSED" });
    });

    it("rejects an in-flight duplicate", () => {
        const hash = hashRequest({ title: "First" });

        expect(decideIdempotency({ requestHash: hash, state: "in_progress" }, hash)).toEqual({ type: "reject", reason: "IN_FLIGHT" });
    });

    it("replays a completed response for the same key and payload", () => {
        const hash = hashRequest({ title: "First" });
        const responseBody = { id: "task-1" };

        expect(decideIdempotency({ requestHash: hash, state: "succeeded", responseBody, responseStatus: 201 }, hash)).toEqual({ type: "replay", responseBody, responseStatus: 201 });
    });
});
