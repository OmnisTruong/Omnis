import { NextResponse } from "next/server";

import { projectUpdateSchema } from "@omnis/api-contracts/project";

import { createSupabaseServerClient } from "../../../../../lib/supabase/server";
import { detachAndDeleteProject, getProject, updateProject } from "../../../../../lib/projects/repository";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user)
        return NextResponse.json(
            { error: { code: "UNAUTHENTICATED", message: "Authentication is required." } },
            { status: 401 }
        );
    try {
        const data = await getProject(authData.user.id, (await context.params).id);
        return NextResponse.json({ data });
    } catch (error) {
        const notFound = error instanceof Error && error.message === "PROJECT_NOT_FOUND";
        return NextResponse.json(
            {
                error: {
                    code: notFound ? "NOT_FOUND" : "INTERNAL_ERROR",
                    message: notFound ? "Project not found." : "Could not load project."
                }
            },
            { status: notFound ? 404 : 500 }
        );
    }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
    const parsed = projectUpdateSchema.safeParse(await request.json());
    if (!parsed.success)
        return NextResponse.json(
            { error: { code: "VALIDATION_ERROR", message: "Invalid project data.", details: parsed.error.flatten() } },
            { status: 422 }
        );
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user)
        return NextResponse.json(
            { error: { code: "UNAUTHENTICATED", message: "Authentication is required." } },
            { status: 401 }
        );
    try {
        const data = await updateProject(authData.user.id, (await context.params).id, parsed.data);
        return NextResponse.json({ data });
    } catch (error) {
        const notFound = error instanceof Error && error.message === "PROJECT_NOT_FOUND";
        return NextResponse.json(
            {
                error: {
                    code: notFound ? "NOT_FOUND" : "INTERNAL_ERROR",
                    message: notFound ? "Project not found." : "Could not update project."
                }
            },
            { status: notFound ? 404 : 500 }
        );
    }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user)
        return NextResponse.json(
            { error: { code: "UNAUTHENTICATED", message: "Authentication is required." } },
            { status: 401 }
        );
    try {
        await detachAndDeleteProject(authData.user.id, (await context.params).id);
        return new NextResponse(null, { status: 204 });
    } catch {
        return NextResponse.json(
            { error: { code: "INTERNAL_ERROR", message: "Could not delete project." } },
            { status: 500 }
        );
    }
}
