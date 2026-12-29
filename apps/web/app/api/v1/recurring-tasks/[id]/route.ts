import { NextResponse } from "next/server";

import { recurringTaskCreateSchema } from "@omnis/api-contracts/recurring-task";

import { createSupabaseServerClient } from "../../../../../lib/supabase/server";
import { updateRecurringTaskSeries } from "../../../../../lib/recurring-tasks/repository";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
    const parsed = recurringTaskCreateSchema.safeParse(await request.json());
    if (!parsed.success) {
        return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid recurring task data.", details: parsed.error.flatten() } }, { status: 422 });
    }
    try {
        const supabase = await createSupabaseServerClient();
        const { data: authData, error } = await supabase.auth.getUser();
        if (error || !authData.user) {
            return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
        }
        const { id } = await context.params;
        return NextResponse.json({ data: await updateRecurringTaskSeries(authData.user.id, id, parsed.data) });
    } catch (error) {
        const notFound = error instanceof Error && error.message === "SERIES_NOT_FOUND";
        return NextResponse.json({ error: { code: notFound ? "NOT_FOUND" : "INTERNAL_ERROR", message: notFound ? "Recurring task not found." : "Could not update recurring task." } }, { status: notFound ? 404 : 500 });
    }
}
