import { NextResponse } from "next/server";

import { reviewQuerySchema } from "@omnis/api-contracts/review";

import { getWeeklyReview } from "../../../../../lib/reviews/repository";

export async function GET(request: Request) {
    const parsed = reviewQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!parsed.success)
        return NextResponse.json(
            {
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Invalid weekly review filters.",
                    details: parsed.error.flatten()
                }
            },
            { status: 422 }
        );
    try {
        return NextResponse.json({ data: await getWeeklyReview(parsed.data) });
    } catch (error) {
        const code = error instanceof Error ? error.message : "REVIEW_READ_FAILED";
        return NextResponse.json(
            {
                error: {
                    code: code === "UNAUTHENTICATED" ? code : "INTERNAL_ERROR",
                    message:
                        code === "UNAUTHENTICATED" ? "Authentication is required." : "Could not load weekly review."
                }
            },
            { status: code === "UNAUTHENTICATED" ? 401 : 500 }
        );
    }
}
