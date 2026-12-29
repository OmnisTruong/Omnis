import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "../../../../../../lib/supabase/server";
import { cancelRecurringTaskOccurrence } from "../../../../../../lib/recurring-tasks/repository";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
    try {
        const supabase = await createSupabaseServerClient();
        const { data: authData, error } = await supabase.auth.getUser();
        if (error || !authData.user) {
            return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
        }
        const { id } = await context.params;
        await cancelRecurringTaskOccurrence(authData.user.id, id);
        return new NextResponse(null, { status: 204 });
    } catch {
        return NextResponse.json({ error: { code: "NOT_FOUND", message: "Occurrence not found." } }, { status: 404 });
    }
}
