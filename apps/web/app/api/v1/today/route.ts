import { NextResponse } from "next/server";

import { todayQuerySchema } from "@omnis/api-contracts/today";

import { getToday } from "../../../../lib/today/repository";

function errorResponse(code: string, message: string, status: number, details?: unknown) {
    return NextResponse.json({ error: { code, message, ...(details === undefined ? {} : { details }) } }, { status });
}

export async function GET(request: Request) {
    const parsed = todayQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!parsed.success)
        return errorResponse("VALIDATION_ERROR", "Invalid Today filters.", 422, parsed.error.flatten());
    try {
        return NextResponse.json({ data: await getToday(parsed.data) });
    } catch (error) {
        const code = error instanceof Error ? error.message : "TODAY_READ_FAILED";
        if (code === "UNAUTHENTICATED") return errorResponse(code, "Authentication is required.", 401);
        return errorResponse("INTERNAL_ERROR", "Could not load Today.", 500);
    }
}
