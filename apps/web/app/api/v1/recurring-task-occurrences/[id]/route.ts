import { NextResponse } from "next/server";

import { recurringTaskOccurrenceUpdateSchema } from "@omnis/api-contracts/recurring-task";

import { createSupabaseServerClient } from "../../../../../lib/supabase/server";
import { updateRecurringTaskOccurrence } from "../../../../../lib/recurring-tasks/repository";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
    const parsed = recurringTaskOccurrenceUpdateSchema.safeParse(await request.json());
    if (!parsed.success) {
        return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid occurrence data.", details: parsed.error.flatten() } }, { status: 422 });
    }
    try {
        const supabase = await createSupabaseServerClient();
        const { data: authData, error } = await supabase.auth.getUser();
        if (error || !authData.user) {
            return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
        }
        const { id } = await context.params;
        return NextResponse.json({ data: await updateRecurringTaskOccurrence(authData.user.id, id, parsed.data) });
    } catch {
        return NextResponse.json({ error: { code: "NOT_FOUND", message: "Occurrence not found." } }, { status: 404 });
    }
}
