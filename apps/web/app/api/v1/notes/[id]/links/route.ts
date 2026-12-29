import { NextResponse } from "next/server";

import { noteLinksSchema } from "@omnis/api-contracts/note";

import { createSupabaseServerClient } from "../../../../../../lib/supabase/server";
import { getNote, replaceNoteLinks } from "../../../../../../lib/notes/repository";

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
        const note = await getNote(user.id, id);
        return NextResponse.json({
            data: {
                taskIds: note.note_task_links?.map((link: { task_id: string }) => link.task_id) ?? [],
                projectIds: note.note_project_links?.map((link: { project_id: string }) => link.project_id) ?? []
            }
        });
    } catch (error) {
        const notFound = error instanceof Error && error.message === "NOTE_NOT_FOUND";
        return errorResponse(
            notFound ? "NOT_FOUND" : "INTERNAL_ERROR",
            notFound ? "Note not found." : "Could not load Note links.",
            notFound ? 404 : 500
        );
    }
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return errorResponse("VALIDATION_ERROR", "Invalid JSON body.", 422);
    }
    const parsed = noteLinksSchema.safeParse(body);
    if (!parsed.success) return errorResponse("VALIDATION_ERROR", "Invalid Note links.", 422, parsed.error.flatten());
    const user = await authenticatedUser();
    if (!user) return errorResponse("UNAUTHENTICATED", "Authentication is required.", 401);
    try {
        const { id } = await context.params;
        const note = await replaceNoteLinks(user.id, id, parsed.data);
        return NextResponse.json({ data: note });
    } catch (error) {
        const code = error instanceof Error ? error.message : "NOTE_LINK_UPDATE_FAILED";
        const notFound = code === "NOTE_NOT_FOUND";
        const forbidden = code === "OWNERSHIP_REFERENCE_INVALID";
        return errorResponse(
            notFound ? "NOT_FOUND" : forbidden ? "FORBIDDEN" : "INTERNAL_ERROR",
            notFound
                ? "Note not found."
                : forbidden
                  ? "Referenced records are not owned by this account."
                  : "Could not update Note links.",
            notFound ? 404 : forbidden ? 403 : 500
        );
    }
}
