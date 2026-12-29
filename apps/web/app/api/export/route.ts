import { NextResponse } from "next/server";

import { buildExportBundle, type ExportData, type ExportRecord } from "../../../lib/export/bundle";
import { buildAccountAuditEvent } from "../../../lib/account/lifecycle";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

const EXPORT_TABLES = [
    ["profiles", "profiles"],
    ["life_areas", "lifeAreas"],
    ["tasks", "tasks"],
    ["notes", "notes"],
    ["events", "events"],
    ["reminders", "reminders"],
    ["projects", "projects"]
] as const;

/** Returns an owner-scoped JSON export with no session credentials. */
export async function GET() {
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
        return NextResponse.json(
            { error: { code: "UNAUTHENTICATED", message: "Authentication is required." } },
            { status: 401 }
        );
    }

    try {
        const results = await Promise.all(
            EXPORT_TABLES.map(async ([table, key]) => {
                const query = supabase.from(table).select("*");
                const { data, error } = await query;
                if (error) throw error;
                return [key, (data ?? []) as ExportRecord[]] as const;
            })
        );
        const data = Object.fromEntries(results) as ExportData;
        const bundle = buildExportBundle(authData.user.id, data);
        const auditEvent = buildAccountAuditEvent(authData.user.id, "export");
        const { error: auditError } = await supabase.rpc("record_account_audit", {
            p_action: auditEvent.action,
            p_owner_id: auditEvent.ownerId
        });
        if (auditError) throw auditError;
        return new NextResponse(JSON.stringify(bundle), {
            headers: {
                "Cache-Control": "no-store",
                "Content-Disposition": 'attachment; filename="omnis-export.json"',
                "Content-Type": "application/json; charset=utf-8"
            },
            status: 200
        });
    } catch {
        return NextResponse.json(
            { error: { code: "EXPORT_FAILED", message: "Could not export personal data." } },
            { status: 500 }
        );
    }
}
