import { NextResponse } from "next/server";

import { buildAccountAuditEvent } from "../../../../lib/account/lifecycle";
import { createSupabaseAdminClient } from "../../../../lib/supabase/admin";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

/** Deletes the authenticated account only after an explicit confirmation phrase. */
export async function DELETE(request: Request) {
    let confirmation = "";
    try {
        confirmation = (await request.json()).confirmation;
    } catch {
        confirmation = "";
    }

    if (confirmation !== "DELETE MY ACCOUNT") {
        return NextResponse.json(
            {
                error: {
                    code: "ACCOUNT_DELETION_CONFIRMATION_REQUIRED",
                    message: 'Type "DELETE MY ACCOUNT" to confirm.'
                }
            },
            { status: 422 }
        );
    }

    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
        return NextResponse.json(
            { error: { code: "UNAUTHENTICATED", message: "Authentication is required." } },
            { status: 401 }
        );
    }

    try {
        const auditEvent = buildAccountAuditEvent(authData.user.id, "delete");
        const admin = createSupabaseAdminClient();
        const { error: cleanupError } = await admin.rpc("delete_account_data", {
            p_owner_id: auditEvent.ownerId
        });
        if (cleanupError) throw cleanupError;

        const { error } = await admin.auth.admin.deleteUser(authData.user.id);
        if (error) throw error;
        await supabase.auth.signOut();
        return new NextResponse(null, { status: 204 });
    } catch {
        return NextResponse.json(
            { error: { code: "ACCOUNT_DELETION_FAILED", message: "Could not delete the account." } },
            { status: 500 }
        );
    }
}
