import { NextResponse } from "next/server";
import { z } from "zod";

import { createSupabaseServerClient } from "../../../../lib/supabase/server";

const signUpSchema = z
    .object({
        email: z.string().email().max(320),
        password: z.string().min(8).max(256),
        displayName: z.string().trim().min(1).max(120)
    })
    .strict();

/**
 * Creates an account without returning session tokens in the response body.
 *
 * @param {Request} request - Incoming sign-up request.
 * @returns {Promise<NextResponse>} Safe success or generic error response.
 */
export async function POST(request: Request) {
    const result = signUpSchema.safeParse(await request.json());

    if (!result.success) {
        return NextResponse.json(
            { error: { code: "VALIDATION_ERROR", message: "Enter a valid name, email, and password." } },
            { status: 422 }
        );
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signUp({
        email: result.data.email,
        password: result.data.password,
        options: { data: { display_name: result.data.displayName } }
    });

    if (error) {
        return NextResponse.json(
            { error: { code: "SIGN_UP_FAILED", message: "Could not create your account." } },
            { status: 400 }
        );
    }

    return NextResponse.json({ data: { created: true } }, { status: 201 });
}
