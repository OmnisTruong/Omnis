import { NextResponse } from "next/server";

import { reminderCreateSchema, reminderListQuerySchema } from "@omnis/api-contracts/reminder";

import { createSupabaseServerClient } from "../../../../lib/supabase/server";
import { insertReminder, listReminders } from "../../../../lib/reminders/repository";

function errorResponse(code: string, message: string, status: number, details?: unknown) {
    return NextResponse.json({ error: { code, message, details } }, { status });
}

export async function GET(request: Request) {
    const parsed = reminderListQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!parsed.success)
        return errorResponse("VALIDATION_ERROR", "Invalid reminder filters.", 422, parsed.error.flatten());
    try {
        const result = await listReminders(parsed.data);
        return NextResponse.json({
            data: result.data,
            pagination: {
                page: parsed.data.page,
                pageSize: parsed.data.pageSize,
                totalItems: result.totalItems,
                totalPages: Math.ceil(result.totalItems / parsed.data.pageSize)
            }
        });
    } catch (error) {
        const unauthenticated = error instanceof Error && error.message === "UNAUTHENTICATED";
        return errorResponse(
            unauthenticated ? "UNAUTHENTICATED" : "INTERNAL_ERROR",
            unauthenticated ? "Authentication is required." : "Could not load reminders.",
            unauthenticated ? 401 : 500
        );
    }
}

export async function POST(request: Request) {
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return errorResponse("VALIDATION_ERROR", "Invalid JSON body.", 422);
    }
    const parsed = reminderCreateSchema.safeParse(body);
    if (!parsed.success)
        return errorResponse("VALIDATION_ERROR", "Invalid reminder data.", 422, parsed.error.flatten());
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return errorResponse("UNAUTHENTICATED", "Authentication is required.", 401);
    try {
        return NextResponse.json({ data: await insertReminder(data.user.id, parsed.data) }, { status: 201 });
    } catch (caught) {
        const code = caught instanceof Error ? caught.message : "REMINDER_CREATE_FAILED";
        if (code === "OWNERSHIP_REFERENCE_INVALID")
            return errorResponse("FORBIDDEN", "Referenced records are not owned by this account.", 403);
        return errorResponse("INTERNAL_ERROR", "Could not create reminder.", 500);
    }
}
