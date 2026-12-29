import { NextResponse } from "next/server";

import { reminderUpdateSchema } from "@omnis/api-contracts/reminder";

import { createSupabaseServerClient } from "../../../../../lib/supabase/server";
import { getReminder, updateReminder } from "../../../../../lib/reminders/repository";

function errorResponse(code: string, message: string, status: number, details?: unknown) {
    return NextResponse.json({ error: { code, message, details } }, { status });
}

async function getUser() {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    return error || !data.user ? null : data.user;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
    const user = await getUser();
    if (!user) return errorResponse("UNAUTHENTICATED", "Authentication is required.", 401);
    try {
        return NextResponse.json({ data: await getReminder(user.id, (await context.params).id) });
    } catch {
        return errorResponse("NOT_FOUND", "Reminder not found.", 404);
    }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return errorResponse("VALIDATION_ERROR", "Invalid JSON body.", 422);
    }
    const parsed = reminderUpdateSchema.safeParse(body);
    if (!parsed.success)
        return errorResponse("VALIDATION_ERROR", "Invalid reminder data.", 422, parsed.error.flatten());
    const user = await getUser();
    if (!user) return errorResponse("UNAUTHENTICATED", "Authentication is required.", 401);
    try {
        return NextResponse.json({ data: await updateReminder(user.id, (await context.params).id, parsed.data) });
    } catch (caught) {
        const code = caught instanceof Error ? caught.message : "REMINDER_UPDATE_FAILED";
        if (code === "REMINDER_NOT_FOUND") return errorResponse("NOT_FOUND", "Reminder not found.", 404);
        if (code === "OWNERSHIP_REFERENCE_INVALID")
            return errorResponse("FORBIDDEN", "Referenced records are not owned by this account.", 403);
        if (code === "REMINDER_NOT_RESCHEDULABLE")
            return errorResponse("CONFLICT", "Only scheduled reminders can be changed.", 409);
        return errorResponse("INTERNAL_ERROR", "Could not update reminder.", 500);
    }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
    const user = await getUser();
    if (!user) return errorResponse("UNAUTHENTICATED", "Authentication is required.", 401);
    try {
        await updateReminder(user.id, (await context.params).id, { status: "cancelled" });
        return new NextResponse(null, { status: 204 });
    } catch (caught) {
        return errorResponse(
            caught instanceof Error && caught.message === "REMINDER_NOT_FOUND" ? "NOT_FOUND" : "INTERNAL_ERROR",
            "Could not cancel reminder.",
            caught instanceof Error && caught.message === "REMINDER_NOT_FOUND" ? 404 : 500
        );
    }
}
