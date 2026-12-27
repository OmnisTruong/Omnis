import { NextResponse } from "next/server";
import { z } from "zod";

import { createSupabaseServerClient } from "../../../../lib/supabase/server";

const signInSchema = z
    .object({
        email: z.string().email().max(320),
        password: z.string().min(8).max(256)
    })
    .strict();

/**
 * Signs a user in without returning session tokens in the response body.
 *
 * @param {Request} request - Incoming sign-in request.
 * @returns {Promise<NextResponse>} Safe success or generic error response.
 */
export async function POST(request: Request) {
    const result = signInSchema.safeParse(await request.json());

    if (!result.success) {
        return NextResponse.json(
            { error: { code: "VALIDATION_ERROR", message: "Invalid sign-in data." } },
            { status: 422 }
        );
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword(result.data);

    if (error) {
        return NextResponse.json(
            { error: { code: "AUTHENTICATION_FAILED", message: "Email or password is invalid." } },
            { status: 401 }
        );
    }

    return NextResponse.json({ data: { authenticated: true } });
}
