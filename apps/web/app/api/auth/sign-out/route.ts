import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "../../../../lib/supabase/server";

/**
 * Signs the current user out and clears the server-managed session.
 *
 * @returns {Promise<NextResponse>} Empty success response or a generic server error.
 */
export async function POST() {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
        return NextResponse.json(
            { error: { code: "SIGN_OUT_FAILED", message: "Could not sign out." } },
            { status: 500 }
        );
    }

    return new NextResponse(null, { status: 204 });
}
