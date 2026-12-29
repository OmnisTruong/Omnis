import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getPublicEnv, hasSupabaseConfig } from "./lib/env";

/**
 * Refreshes the Supabase cookie session before a request reaches the app.
 *
 * @param {NextRequest} request - Incoming Next.js request.
 * @returns {Promise<NextResponse>} Response carrying refreshed session cookies.
 */
export async function middleware(request: NextRequest) {
    const response = NextResponse.next({ request });
    const env = getPublicEnv();

    if (!hasSupabaseConfig(env)) {
        return response;
    }

    const supabase = createServerClient(
        env.NEXT_PUBLIC_SUPABASE_URL as string,
        env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        request.cookies.set(name, value);
                        response.cookies.set(name, value, options);
                    });
                }
            }
        }
    );

    const { data } = await supabase.auth.getUser();
    const pathname = request.nextUrl.pathname;
    const isPublicPage = pathname === "/sign-in" || pathname === "/sign-up";
    const isApiRoute = pathname.startsWith("/api/");

    if (!data.user && !isPublicPage && !isApiRoute) {
        const signInUrl = request.nextUrl.clone();
        signInUrl.pathname = "/sign-in";
        signInUrl.search = `?next=${encodeURIComponent(pathname)}`;
        return NextResponse.redirect(signInUrl);
    }

    return response;
}

export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
