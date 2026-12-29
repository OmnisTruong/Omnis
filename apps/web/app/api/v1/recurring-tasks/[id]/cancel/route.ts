import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "../../../../../../lib/supabase/server";
import { cancelRecurringTaskSeries } from "../../../../../../lib/recurring-tasks/repository";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
    try {
        const supabase = await createSupabaseServerClient();
        const { data: authData, error } = await supabase.auth.getUser();
        if (error || !authData.user) {
            return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
        }
        const { id } = await context.params;
        await cancelRecurringTaskSeries(authData.user.id, id);
        return new NextResponse(null, { status: 204 });
    } catch (error) {
        const notFound = error instanceof Error && error.message === "SERIES_NOT_FOUND";
        return NextResponse.json({ error: { code: notFound ? "NOT_FOUND" : "INTERNAL_ERROR", message: notFound ? "Recurring task not found." : "Could not cancel recurring task." } }, { status: notFound ? 404 : 500 });
    }
}
