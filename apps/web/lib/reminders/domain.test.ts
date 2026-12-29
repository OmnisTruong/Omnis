import { describe, expect, it } from "vitest";

import {
    canRetryDelivery,
    canTransitionReminder,
    dailyReviewOccurrence,
    reminderOccurrenceKey,
    retryDelayMs
} from "./domain";

describe("Reminder delivery domain", () => {
    it("creates a stable occurrence key", () => {
        expect(reminderOccurrenceKey("r1", "2026-01-01T20:00:00+07:00")).toBe("r1:2026-01-01T13:00:00.000Z");
    });

    it("bounds retries and prevents retry after the attempt cap", () => {
        expect(canRetryDelivery("retryable_failed", 4)).toBe(true);
        expect(canRetryDelivery("retryable_failed", 5)).toBe(false);
        expect(retryDelayMs(20, 0)).toBeLessThanOrEqual(15 * 60_000);
    });

    it("allows only scheduled reminder terminal transitions", () => {
        expect(canTransitionReminder("scheduled", "cancelled")).toBe(true);
        expect(canTransitionReminder("fired", "cancelled")).toBe(false);
    });

    it("computes daily review using the profile timezone", () => {
        const result = dailyReviewOccurrence(new Date("2026-01-01T12:00:00Z"), "Asia/Ho_Chi_Minh", "20:00");
        expect(result.localDate).toBe("2026-01-01");
        expect(result.scheduledFor).toBe("2026-01-01T13:00:00.000Z");
    });
});
