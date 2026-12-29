import { NextResponse } from "next/server";

import { recurringTaskCreateSchema } from "@omnis/api-contracts/recurring-task";

import { createSupabaseServerClient } from "../../../../lib/supabase/server";
import { createRecurringTaskSeries, listRecurringTaskSeries } from "../../../../lib/recurring-tasks/repository";

export async function GET() {
    try {
        const supabase = await createSupabaseServerClient();
        const { data: authData, error } = await supabase.auth.getUser();
        if (error || !authData.user) {
            return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
        }
        return NextResponse.json({ data: await listRecurringTaskSeries(authData.user.id) });
    } catch {
        return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not load recurring tasks." } }, { status: 500 });
    }
}

export async function POST(request: Request) {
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
        return NextResponse.json({ data: await createRecurringTaskSeries(authData.user.id, parsed.data) }, { status: 201 });
    } catch {
        return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not create recurring task." } }, { status: 500 });
    }
}
