import { NextResponse } from "next/server";

import { getPublicEnv, hasSupabaseConfig } from "../../../lib/env";

export const dynamic = "force-dynamic";

/**
 * Reports whether the application has the public configuration needed to start.
 *
 * @returns {Promise<NextResponse>} A safe readiness response without secret values.
 */
export async function GET() {
    const env = getPublicEnv();

    return NextResponse.json({
        status: "ok",
        app: env.NEXT_PUBLIC_APP_NAME,
        supabaseConfigured: hasSupabaseConfig(env)
    });
}
