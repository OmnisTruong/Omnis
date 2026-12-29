import { NextResponse } from "next/server";

import { noteUpdateSchema } from "@omnis/api-contracts/note";

import { createSupabaseServerClient } from "../../../../../lib/supabase/server";
import { deleteNote, getNote, updateNote } from "../../../../../lib/notes/repository";

function errorResponse(code: string, message: string, status: number, details?: unknown) {
    return NextResponse.json({ error: { code, message, details } }, { status });
}

async function authenticatedUser() {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    return error || !data.user ? null : data.user;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
    const user = await authenticatedUser();
    if (!user) return errorResponse("UNAUTHENTICATED", "Authentication is required.", 401);
    try {
        const { id } = await context.params;
        return NextResponse.json({ data: await getNote(user.id, id) });
    } catch (error) {
        const notFound = error instanceof Error && error.message === "NOTE_NOT_FOUND";
        return errorResponse(
            notFound ? "NOT_FOUND" : "INTERNAL_ERROR",
            notFound ? "Note not found." : "Could not load Note.",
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
    const parsed = noteUpdateSchema.safeParse(body);
    if (!parsed.success) return errorResponse("VALIDATION_ERROR", "Invalid Note data.", 422, parsed.error.flatten());
    const user = await authenticatedUser();
    if (!user) return errorResponse("UNAUTHENTICATED", "Authentication is required.", 401);
    try {
        const { id } = await context.params;
        return NextResponse.json({ data: await updateNote(user.id, id, parsed.data) });
    } catch (error) {
        const notFound = error instanceof Error && error.message === "NOTE_NOT_FOUND";
        return errorResponse(
            notFound ? "NOT_FOUND" : "INTERNAL_ERROR",
            notFound ? "Note not found." : "Could not update Note.",
            notFound ? 404 : 500
        );
    }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
    const user = await authenticatedUser();
    if (!user) return errorResponse("UNAUTHENTICATED", "Authentication is required.", 401);
    try {
        const { id } = await context.params;
        await deleteNote(user.id, id);
        return new NextResponse(null, { status: 204 });
    } catch (error) {
        const notFound = error instanceof Error && error.message === "NOTE_NOT_FOUND";
        return errorResponse(
            notFound ? "NOT_FOUND" : "INTERNAL_ERROR",
            notFound ? "Note not found." : "Could not delete Note.",
            notFound ? 404 : 500
        );
    }
}
