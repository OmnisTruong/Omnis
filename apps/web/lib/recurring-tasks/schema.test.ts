import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const migration = readFileSync(join(process.cwd(), "supabase/migrations/202612300014_recurring_tasks.sql"), "utf8");

describe("Recurring Tasks schema", () => {
    it("stores owner-scoped series and occurrence history with idempotent keys", () => {
        expect(migration).toContain("create table public.recurring_task_series");
        expect(migration).toContain("create table public.recurring_task_occurrences");
        expect(migration).toContain("timezone text not null");
        expect(migration).toContain("occurrence_key text not null");
        expect(migration).toContain("unique (series_id, occurrence_key)");
        expect(migration).toContain("foreign key (owner_id, series_id)");
        expect(migration).toContain("foreign key (owner_id, task_id)");
        expect(migration).toContain("on delete restrict");
        expect(migration).toContain("status in ('pending', 'generated', 'skipped', 'cancelled')");
        expect(migration).toContain("enable row level security");
        expect(migration).toContain("recurring_task_series_owner_all");
        expect(migration).toContain("recurring_task_occurrences_owner_all");
    });
});
