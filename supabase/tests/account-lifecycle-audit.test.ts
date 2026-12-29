import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

describe("account lifecycle migration", () => {
    const migration = readFileSync(
        join(process.cwd(), "supabase/migrations/202612300011_account_lifecycle_audit.sql"),
        "utf8"
    );

    it("stores only allowlisted lifecycle metadata and enables RLS", () => {
        expect(migration).toContain("create table public.account_audit_log");
        expect(migration).toContain("action in ('export', 'delete')");
        expect(migration).toContain("alter table public.account_audit_log enable row level security");
        expect(migration).toContain("revoke all on public.account_audit_log from anon, authenticated");
    });

    it("guards RPCs by owner or service role and deletes dependent records", () => {
        expect(migration).toContain("auth.role() <> 'service_role'");
        expect(migration).toContain("create or replace function public.delete_account_data");
        expect(migration).toContain("delete from public.note_task_links");
        expect(migration).toContain("delete from public.profiles where id = p_owner_id");
        expect(migration).toContain("grant execute on function public.delete_account_data(uuid) to authenticated");
    });
});
