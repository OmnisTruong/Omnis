import { NextResponse } from "next/server";

import { searchQuerySchema } from "@omnis/api-contracts/search";

import { searchRecords } from "../../../../lib/search/repository";

function errorResponse(code: string, message: string, status: number, details?: unknown) {
    return NextResponse.json({ error: { code, message, details } }, { status });
}

/** Handles bounded, owner-scoped unified search requests. */
export async function GET(request: Request) {
    const parsed = searchQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!parsed.success) return errorResponse("VALIDATION_ERROR", "Invalid search filters.", 422, parsed.error.flatten());

    try {
        const result = await searchRecords(parsed.data);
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
            unauthenticated ? "Authentication is required." : "Could not search records.",
            unauthenticated ? 401 : 500
        );
    }
}
