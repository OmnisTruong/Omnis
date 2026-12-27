import { NextResponse } from "next/server";

import { captureSchema } from "@omnis/api-contracts/capture";

import { captureRecord } from "../../../../lib/capture/service";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export async function POST(request: Request) {
    const parsed = captureSchema.safeParse(await request.json());

    if (!parsed.success) {
        return NextResponse.json(
            { error: { code: "VALIDATION_ERROR", message: "Invalid capture data.", details: parsed.error.flatten() } },
            { status: 422 }
        );
    }

    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
        return NextResponse.json(
            { error: { code: "UNAUTHENTICATED", message: "Authentication is required." } },
            { status: 401 }
        );
    }

    try {
        const result = await captureRecord(authData.user.id, parsed.data);
        return NextResponse.json(
            { data: result.responseBody, replay: result.replay },
            { status: result.responseStatus }
        );
    } catch (error) {
        const code = error instanceof Error ? error.message : "INTERNAL_ERROR";
        const known = {
            IDEMPOTENCY_KEY_REUSED: [
                "IDEMPOTENCY_KEY_REUSED",
                "This capture key was already used for another payload.",
                422
            ],
            IDEMPOTENCY_IN_FLIGHT: ["CONFLICT", "This capture is already being processed.", 409],
            OWNERSHIP_REFERENCE_INVALID: ["FORBIDDEN", "Referenced records are not owned by this account.", 403]
        } as const;
        const response = known[code as keyof typeof known];
        return NextResponse.json(
            {
                error: {
                    code: response?.[0] ?? "INTERNAL_ERROR",
                    message: response?.[1] ?? "Could not capture record."
                }
            },
            { status: response?.[2] ?? 500 }
        );
    }
}
