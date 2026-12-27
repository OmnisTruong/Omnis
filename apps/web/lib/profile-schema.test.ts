import { describe, expect, it } from "vitest";

import { isValidTimezone, profileUpdateSchema } from "./profile-schema";

describe("profileUpdateSchema", () => {
    it("accepts a valid IANA timezone and profile preferences", () => {
        const result = profileUpdateSchema.safeParse({
            displayName: "A user",
            locale: "vi-VN",
            timezone: "Asia/Ho_Chi_Minh",
            weekStartDay: 1,
            defaultReminderTime: "20:00",
            dailyReviewEnabled: true
        });

        expect(result.success).toBe(true);
    });

    it("rejects an invalid timezone", () => {
        expect(isValidTimezone("Mars/Olympus")).toBe(false);
    });

    it("rejects unknown fields instead of allowing over-posting", () => {
        const result = profileUpdateSchema.safeParse({ timezone: "UTC", isAdmin: true });

        expect(result.success).toBe(false);
    });

    it("rejects malformed reminder time", () => {
        const result = profileUpdateSchema.safeParse({ timezone: "UTC", defaultReminderTime: "8pm" });

        expect(result.success).toBe(false);
    });
});
