import { NextResponse } from "next/server";

import { recurringTaskGenerateSchema } from "@omnis/api-contracts/recurring-task";

import { createSupabaseServerClient } from "../../../../../../lib/supabase/server";
import { generateRecurringTaskOccurrences } from "../../../../../../lib/recurring-tasks/repository";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
    const parsed = recurringTaskGenerateSchema.safeParse(await request.json());
    if (!parsed.success) {
        return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid generation range.", details: parsed.error.flatten() } }, { status: 422 });
    }
    try {
        const supabase = await createSupabaseServerClient();
        const { data: authData, error } = await supabase.auth.getUser();
        if (error || !authData.user) {
            return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
        }
        const { id } = await context.params;
        return NextResponse.json({ data: await generateRecurringTaskOccurrences(authData.user.id, id, parsed.data) });
    } catch (error) {
        const code = error instanceof Error ? error.message : "INTERNAL_ERROR";
        const status = code === "SERIES_NOT_FOUND" ? 404 : code === "SERIES_INACTIVE" ? 409 : 500;
        return NextResponse.json({ error: { code: status === 404 ? "NOT_FOUND" : status === 409 ? "CONFLICT" : "INTERNAL_ERROR", message: status === 404 ? "Recurring task not found." : status === 409 ? "Recurring task is inactive." : "Could not generate occurrences." } }, { status });
    }
}
