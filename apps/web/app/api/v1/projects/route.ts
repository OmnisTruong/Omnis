import { NextResponse } from "next/server";

import { projectCreateSchema, projectListQuerySchema } from "@omnis/api-contracts/project";

import { insertProject, listProjects } from "../../../../lib/projects/repository";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export async function GET(request: Request) {
    const parsed = projectListQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!parsed.success)
        return NextResponse.json(
            {
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Invalid project filters.",
                    details: parsed.error.flatten()
                }
            },
            { status: 422 }
        );
    try {
        const result = await listProjects(parsed.data);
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
        const code = error instanceof Error ? error.message : "INTERNAL_ERROR";
        const notConfigured = code === "SUPABASE_NOT_CONFIGURED";
        const unauthenticated = code === "UNAUTHENTICATED";
        return NextResponse.json(
            {
                error: {
                    code: notConfigured
                        ? "SERVICE_UNAVAILABLE"
                        : unauthenticated
                          ? "UNAUTHENTICATED"
                          : "INTERNAL_ERROR",
                    message: notConfigured
                        ? "Data services are not configured."
                        : unauthenticated
                          ? "Authentication is required."
                          : "Could not load projects."
                }
            },
            { status: notConfigured ? 503 : unauthenticated ? 401 : 500 }
        );
    }
}

export async function POST(request: Request) {
    const parsed = projectCreateSchema.safeParse(await request.json());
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
        const data = await insertProject(authData.user.id, parsed.data);
        return NextResponse.json({ data }, { status: 201 });
    } catch (error) {
        const forbidden = error instanceof Error && error.message === "OWNERSHIP_REFERENCE_INVALID";
        return NextResponse.json(
            {
                error: {
                    code: forbidden ? "FORBIDDEN" : "INTERNAL_ERROR",
                    message: forbidden
                        ? "Referenced records are not owned by this account."
                        : "Could not create project."
                }
            },
            { status: forbidden ? 403 : 500 }
        );
    }
}
