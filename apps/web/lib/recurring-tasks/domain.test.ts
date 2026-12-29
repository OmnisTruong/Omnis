import { describe, expect, it } from "vitest";

import {
    canonicalOccurrenceKey,
    generateOccurrenceCandidates,
    type RecurringTaskSeries
} from "./domain";

describe("recurring task occurrence generator", () => {
    it("generates daily occurrences on inclusive boundaries", () => {
        const series: RecurringTaskSeries = {
            id: "series-1",
            ownerId: "owner-1",
            title: "Morning review",
            rule: { kind: "daily", interval: 1 },
            startOn: "2026-12-29",
            endOn: "2026-12-31",
            localTime: "09:30",
            timezone: "Asia/Ho_Chi_Minh"
        };

        expect(generateOccurrenceCandidates(series, "2026-12-29", "2026-12-31")).toEqual([
            {
                occurrenceKey: "2026-12-29T09:30@Asia/Ho_Chi_Minh",
                localDate: "2026-12-29",
                localTime: "09:30",
                status: "scheduled",
                scheduledAt: "2026-12-29T02:30:00.000Z"
            },
            {
                occurrenceKey: "2026-12-30T09:30@Asia/Ho_Chi_Minh",
                localDate: "2026-12-30",
                localTime: "09:30",
                status: "scheduled",
                scheduledAt: "2026-12-30T02:30:00.000Z"
            },
            {
                occurrenceKey: "2026-12-31T09:30@Asia/Ho_Chi_Minh",
                localDate: "2026-12-31",
                localTime: "09:30",
                status: "scheduled",
                scheduledAt: "2026-12-31T02:30:00.000Z"
            }
        ]);
    });

    it("generates only selected weekdays", () => {
        const series: RecurringTaskSeries = {
            id: "series-2",
            ownerId: "owner-1",
            title: "Work blocks",
            rule: { kind: "weekdays", weekdays: [1, 3, 5] },
            startOn: "2026-12-28",
            localTime: "10:00",
            timezone: "UTC"
        };

        expect(generateOccurrenceCandidates(series, "2026-12-28", "2027-01-03")).toMatchObject([
            { localDate: "2026-12-28" },
            { localDate: "2026-12-30" },
            { localDate: "2027-01-01" }
        ]);
        expect(generateOccurrenceCandidates(series, "2026-12-28", "2027-01-03")).toHaveLength(3);
    });

    it("applies weekly intervals from the series start weekday", () => {
        const series: RecurringTaskSeries = {
            id: "series-3",
            ownerId: "owner-1",
            title: "Biweekly planning",
            rule: { kind: "weekly", interval: 2 },
            startOn: "2026-12-28",
            localTime: "08:00",
            timezone: "UTC"
        };

        expect(generateOccurrenceCandidates(series, "2026-12-28", "2027-01-25")).toMatchObject([
            { localDate: "2026-12-28" },
            { localDate: "2027-01-11" },
            { localDate: "2027-01-25" }
        ]);
    });

    it("generates monthly occurrences on the same day without clamping absent dates", () => {
        const series: RecurringTaskSeries = {
            id: "series-4",
            ownerId: "owner-1",
            title: "Month-end review",
            rule: { kind: "monthly" },
            startOn: "2027-01-31",
            localTime: "12:00",
            timezone: "UTC"
        };

        const candidates = generateOccurrenceCandidates(series, "2027-01-01", "2027-04-30");
        expect(candidates.map((candidate) => candidate.localDate)).toEqual(["2027-01-31", "2027-03-31"]);
    });

    it("uses a canonical local identity for each occurrence", () => {
        expect(canonicalOccurrenceKey("2026-12-31", "09:30", "Asia/Ho_Chi_Minh")).toBe(
            "2026-12-31T09:30@Asia/Ho_Chi_Minh"
        );
    });

    it("resolves a valid local time in the stored timezone", () => {
        const series: RecurringTaskSeries = {
            id: "series-5",
            ownerId: "owner-1",
            title: "New York task",
            rule: { kind: "daily", interval: 1 },
            startOn: "2027-01-15",
            localTime: "09:00",
            timezone: "America/New_York"
        };

        expect(generateOccurrenceCandidates(series, "2027-01-15", "2027-01-15")[0]?.scheduledAt).toBe(
            "2027-01-15T14:00:00.000Z"
        );
    });

    it("marks a spring-forward gap as skipped", () => {
        const series: RecurringTaskSeries = {
            id: "series-6",
            ownerId: "owner-1",
            title: "DST gap",
            rule: { kind: "daily", interval: 1 },
            startOn: "2027-03-14",
            localTime: "02:30",
            timezone: "America/New_York"
        };

        expect(generateOccurrenceCandidates(series, "2027-03-14", "2027-03-14")).toEqual([
            {
                occurrenceKey: "2027-03-14T02:30@America/New_York",
                localDate: "2027-03-14",
                localTime: "02:30",
                status: "skipped",
                scheduledAt: null
            }
        ]);
    });

    it("emits one deterministic occurrence for a fall-back overlap", () => {
        const series: RecurringTaskSeries = {
            id: "series-7",
            ownerId: "owner-1",
            title: "DST overlap",
            rule: { kind: "daily", interval: 1 },
            startOn: "2027-11-07",
            localTime: "01:30",
            timezone: "America/New_York"
        };

        const candidates = generateOccurrenceCandidates(series, "2027-11-07", "2027-11-07");
        expect(candidates).toHaveLength(1);
        expect(candidates[0]?.scheduledAt).toBe("2027-11-07T05:30:00.000Z");
    });

    it("rejects invalid timezones, local times and reversed ranges", () => {
        const series: RecurringTaskSeries = {
            id: "series-8",
            ownerId: "owner-1",
            title: "Invalid",
            rule: { kind: "daily", interval: 1 },
            startOn: "2027-01-01",
            localTime: "25:00",
            timezone: "Not/A_Timezone"
        };

        expect(() => canonicalOccurrenceKey("2027-01-01", "25:00", "UTC")).toThrow();
        expect(() => generateOccurrenceCandidates(series, "2027-01-02", "2027-01-01")).toThrow();
        expect(() => generateOccurrenceCandidates(series, "2027-01-01", "2027-01-01")).toThrow();
    });
});
