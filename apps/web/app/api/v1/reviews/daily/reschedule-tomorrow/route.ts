import { NextResponse } from "next/server";

import { reviewTomorrowSchema } from "@omnis/api-contracts/review";

import { applyReviewTomorrow } from "../../../../../../lib/reviews/actions";
import { createSupabaseServerClient } from "../../../../../../lib/supabase/server";

export async function POST(request: Request) {
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: { code: "VALIDATION_ERROR", message: "Invalid JSON body." } },
            { status: 422 }
        );
    }
    const parsed = reviewTomorrowSchema.safeParse(body);
    if (!parsed.success)
        return NextResponse.json(
            {
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Confirmation is required to reschedule.",
                    details: parsed.error.flatten()
                }
            },
            { status: 422 }
        );
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user)
        return NextResponse.json(
            { error: { code: "UNAUTHENTICATED", message: "Authentication is required." } },
            { status: 401 }
        );
    const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("timezone")
        .eq("id", authData.user.id)
        .single();
    if (profileError || !profile)
        return NextResponse.json(
            { error: { code: "INTERNAL_ERROR", message: "Could not load profile." } },
            { status: 500 }
        );
    try {
        const data = await applyReviewTomorrow(authData.user.id, parsed.data, profile.timezone);
        return NextResponse.json({ data });
    } catch (error) {
        const code = error instanceof Error ? error.message : "TASK_RESCHEDULE_FAILED";
        const notFound = code === "TASK_NOT_FOUND";
        const invalid = code === "TASK_NOT_RESCHEDULABLE";
        const missingTime = code === "LOCAL_TIME_REQUIRED";
        return NextResponse.json(
            {
                error: {
                    code: notFound
                        ? "NOT_FOUND"
                        : invalid
                          ? "CONFLICT"
                          : missingTime
                            ? "VALIDATION_ERROR"
                            : "INTERNAL_ERROR",
                    message: notFound
                        ? "Task not found."
                        : invalid
                          ? "Task cannot be rescheduled."
                          : missingTime
                            ? "Choose a time for this unscheduled Task."
                            : "Could not reschedule Task."
                }
            },
            { status: notFound ? 404 : invalid ? 409 : missingTime ? 422 : 500 }
        );
    }
}
