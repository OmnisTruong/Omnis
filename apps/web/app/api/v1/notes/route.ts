import { NextResponse } from "next/server";

import { noteCreateSchema, noteListQuerySchema } from "@omnis/api-contracts/note";

import { createSupabaseServerClient } from "../../../../lib/supabase/server";
import { insertNote, listNotes } from "../../../../lib/notes/repository";

function errorResponse(code: string, message: string, status: number, details?: unknown) {
    return NextResponse.json({ error: { code, message, details } }, { status });
}

export async function GET(request: Request) {
    const parsed = noteListQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!parsed.success) return errorResponse("VALIDATION_ERROR", "Invalid Note filters.", 422, parsed.error.flatten());
    try {
        const result = await listNotes(parsed.data);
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
            unauthenticated ? "Authentication is required." : "Could not load Notes.",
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
    const parsed = noteCreateSchema.safeParse(body);
    if (!parsed.success) return errorResponse("VALIDATION_ERROR", "Invalid Note data.", 422, parsed.error.flatten());
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return errorResponse("UNAUTHENTICATED", "Authentication is required.", 401);
    try {
        return NextResponse.json({ data: await insertNote(authData.user.id, parsed.data) }, { status: 201 });
    } catch (error) {
        const code = error instanceof Error ? error.message : "NOTE_CREATE_FAILED";
        return errorResponse(
            code === "OWNERSHIP_REFERENCE_INVALID" ? "FORBIDDEN" : "INTERNAL_ERROR",
            code === "OWNERSHIP_REFERENCE_INVALID"
                ? "Referenced records are not owned by this account."
                : "Could not create Note.",
            code === "OWNERSHIP_REFERENCE_INVALID" ? 403 : 500
        );
    }
}
