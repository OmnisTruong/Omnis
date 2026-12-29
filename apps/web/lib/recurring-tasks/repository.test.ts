import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    cancelRecurringTaskOccurrence,
    createRecurringTaskSeries,
    generateRecurringTaskOccurrences,
    listRecurringTaskSeries,
    updateRecurringTaskOccurrence
} from "./repository";

const mock = vi.hoisted(() => ({
    series: [] as Array<Record<string, unknown>>,
    occurrences: [] as Array<Record<string, unknown>>,
    tasks: [] as Array<Record<string, unknown>>,
    failNextTaskInsert: false
}));

vi.mock("../supabase/server", () => ({
    createSupabaseServerClient: vi.fn(async () => ({
        from(table: string) {
            if (table === "recurring_task_series") {
                return createQuery(mock.series, (row) => mock.series.push(row));
            }
            if (table === "recurring_task_occurrences") {
                return createQuery(mock.occurrences, (row) => mock.occurrences.push(row));
            }
            return createQuery(mock.tasks, (row) => {
                if (mock.failNextTaskInsert) {
                    mock.failNextTaskInsert = false;
                    throw new Error("TASK_CREATE_FAILED");
                }
                mock.tasks.push(row);
            });
        }
    }))
}));

function createQuery(rows: Array<Record<string, unknown>>, insertRow: (row: Record<string, unknown>) => void) {
    let filtered = rows;
    let pendingUpdate: Record<string, unknown> | null = null;
    const query = {
        select: () => query,
        insert: (row: Record<string, unknown>) => {
            try {
                insertRow({ id: `id-${rows.length + 1}`, is_active: true, ...row });
                filtered = [rows[rows.length - 1]!];
                return query;
            } catch (error) {
                return Promise.resolve({ data: null, error });
            }
        },
        upsert: (row: Record<string, unknown>) => {
            const existing = rows.find((item) => item.series_id === row.series_id && item.occurrence_key === row.occurrence_key);
            if (existing) {
                filtered = [existing];
            } else {
                insertRow({ id: `id-${rows.length + 1}`, ...row });
                filtered = [rows[rows.length - 1]!];
            }
            return query;
        },
        update: (values: Record<string, unknown>) => {
            pendingUpdate = values;
            return query;
        },
        eq: (key: string, value: unknown) => {
            filtered = filtered.filter((row) => row[key] === value);
            return query;
        },
        is: () => query,
        order: () => query,
        range: () => query,
        single: async () => {
            if (pendingUpdate) {
                filtered.forEach((row) => Object.assign(row, pendingUpdate));
                pendingUpdate = null;
            }
            return { data: filtered[0] ?? null, error: filtered[0] ? null : { code: "PGRST116" } };
        },
        then(resolve: (value: { data: Array<Record<string, unknown>>; error: null }) => unknown) {
            if (pendingUpdate) {
                filtered.forEach((row) => Object.assign(row, pendingUpdate));
                pendingUpdate = null;
            }
            return Promise.resolve(resolve({ data: filtered, error: null }));
        }
    };
    return query;
}

beforeEach(() => {
    mock.series = [];
    mock.occurrences = [];
    mock.tasks = [];
    mock.failNextTaskInsert = false;
});

async function createGeneratedSeries() {
    const series = await createRecurringTaskSeries("owner-a", {
        title: "Daily task",
        rule: { kind: "daily", interval: 1 },
        startOn: "2026-12-30",
        localTime: "09:00",
        timezone: "UTC"
    });
    await generateRecurringTaskOccurrences("owner-a", String(series.id), { from: "2026-12-30", to: "2026-12-31" });
    return series;
}

describe("recurring task repository", () => {
    it("lists series only for the requested owner", async () => {
        mock.series.push(
            { id: "series-a", owner_id: "owner-a", title: "A", rule_kind: "daily", interval: 1, start_on: "2026-12-30", local_time: "09:00", timezone: "UTC", is_active: true },
            { id: "series-b", owner_id: "owner-b", title: "B", rule_kind: "daily", interval: 1, start_on: "2026-12-30", local_time: "09:00", timezone: "UTC", is_active: true }
        );
        const result = await listRecurringTaskSeries("owner-a");
        expect(result.map((series) => series.id)).toEqual(["series-a"]);
    });

    it("does not create duplicate tasks when generation is retried after task insertion failed", async () => {
        const series = await createRecurringTaskSeries("owner-a", {
            title: "Daily task",
            rule: { kind: "daily", interval: 1 },
            startOn: "2026-12-30",
            localTime: "09:00",
            timezone: "UTC"
        });
        mock.failNextTaskInsert = true;
        await expect(generateRecurringTaskOccurrences("owner-a", String(series.id), { from: "2026-12-30", to: "2026-12-30" })).rejects.toThrow();
        await generateRecurringTaskOccurrences("owner-a", String(series.id), { from: "2026-12-30", to: "2026-12-30" });
        await generateRecurringTaskOccurrences("owner-a", String(series.id), { from: "2026-12-30", to: "2026-12-30" });
        expect(mock.tasks).toHaveLength(1);
        expect(mock.occurrences).toHaveLength(1);
        expect(mock.occurrences[0]?.status).toBe("generated");
        expect(mock.occurrences[0]?.task_id).toBe(mock.tasks[0]?.id);
    });

    it("rejects generation for an inactive series", async () => {
        const series = await createRecurringTaskSeries("owner-a", {
            title: "Stopped",
            rule: { kind: "daily", interval: 1 },
            startOn: "2026-12-30",
            localTime: "09:00",
            timezone: "UTC"
        });
        mock.series[0]!.is_active = false;
        await expect(generateRecurringTaskOccurrences("owner-a", String(series.id), { from: "2026-12-30", to: "2026-12-30" })).rejects.toThrow("SERIES_INACTIVE");
        expect(mock.tasks).toHaveLength(0);
    });

    it("edits only the targeted occurrence and stores its override", async () => {
        await createGeneratedSeries();
        const first = mock.occurrences[0]!;
        const second = mock.occurrences[1]!;
        await updateRecurringTaskOccurrence("owner-a", String(first.id), { title: "Edited occurrence" });
        expect(mock.tasks[0]?.title).toBe("Edited occurrence");
        expect(mock.tasks[1]?.title).toBe("Daily task");
        expect(first.override).toEqual({ title: "Edited occurrence" });
        expect(second.override).toBeUndefined();
        expect(mock.series[0]?.title).toBe("Daily task");
    });

    it("cancels one occurrence without cancelling its sibling or series", async () => {
        await createGeneratedSeries();
        const first = mock.occurrences[0]!;
        const second = mock.occurrences[1]!;
        await cancelRecurringTaskOccurrence("owner-a", String(first.id));
        expect(first.status).toBe("cancelled");
        expect(second.status).toBe("generated");
        expect(mock.series[0]?.is_active).toBe(true);
        expect(mock.tasks[0]?.status).toBe("cancelled");
        expect(mock.tasks[0]?.deleted_at).toBeTypeOf("string");
    });

    it("does not mutate an occurrence owned by another account", async () => {
        await createGeneratedSeries();
        const first = mock.occurrences[0]!;
        await expect(updateRecurringTaskOccurrence("owner-b", String(first.id), { title: "Intruder" })).rejects.toThrow("OCCURRENCE_NOT_FOUND");
        expect(mock.tasks[0]?.title).toBe("Daily task");
        expect(first.override).toBeUndefined();
    });
});
