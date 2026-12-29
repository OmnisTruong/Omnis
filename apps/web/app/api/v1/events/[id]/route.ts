import { NextResponse } from "next/server";

import { eventUpdateSchema } from "@omnis/api-contracts/event";

import { createSupabaseServerClient } from "../../../../../lib/supabase/server";
import { deleteEvent, getEvent, updateEvent } from "../../../../../lib/events/repository";

function errorResponse(code: string, message: string, status: number, details?: unknown) {
    return NextResponse.json({ error: { code, message, details } }, { status });
}

async function owner() {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    return { supabase, user: error || !data.user ? null : data.user };
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
    const { user } = await owner();
    if (!user) return errorResponse("UNAUTHENTICATED", "Authentication is required.", 401);
    try {
        return NextResponse.json({ data: await getEvent(user.id, (await context.params).id) });
    } catch (error) {
        const notFound = error instanceof Error && error.message === "EVENT_NOT_FOUND";
        return errorResponse(
            notFound ? "NOT_FOUND" : "INTERNAL_ERROR",
            notFound ? "Event not found." : "Could not load event.",
            notFound ? 404 : 500
        );
    }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return errorResponse("VALIDATION_ERROR", "Invalid JSON body.", 422);
    }
    const parsed = eventUpdateSchema.safeParse(body);
    if (!parsed.success) return errorResponse("VALIDATION_ERROR", "Invalid event data.", 422, parsed.error.flatten());
    const { user } = await owner();
    if (!user) return errorResponse("UNAUTHENTICATED", "Authentication is required.", 401);
    try {
        return NextResponse.json({ data: await updateEvent(user.id, (await context.params).id, parsed.data) });
    } catch (error) {
        const code = error instanceof Error ? error.message : "EVENT_UPDATE_FAILED";
        const notFound = code === "EVENT_NOT_FOUND";
        return errorResponse(
            notFound ? "NOT_FOUND" : code === "EVENT_INVALID_WINDOW" ? "VALIDATION_ERROR" : "INTERNAL_ERROR",
            notFound
                ? "Event not found."
                : code === "EVENT_INVALID_WINDOW"
                  ? "End time must be after start time."
                  : "Could not update event.",
            notFound ? 404 : code === "EVENT_INVALID_WINDOW" ? 422 : 500
        );
    }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
    const { user } = await owner();
    if (!user) return errorResponse("UNAUTHENTICATED", "Authentication is required.", 401);
    try {
        await deleteEvent(user.id, (await context.params).id);
        return new NextResponse(null, { status: 204 });
    } catch {
        return errorResponse("INTERNAL_ERROR", "Could not delete event.", 500);
    }
}
