import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getPublicEnv, hasSupabaseConfig } from "../env";

/**
 * Creates a request-scoped Supabase client that stores sessions in httpOnly cookies.
 *
 * @returns {Promise<ReturnType<typeof createServerClient>>} A server-side Supabase client.
 */
export async function createSupabaseServerClient() {
    const env = getPublicEnv();

    if (!hasSupabaseConfig(env)) {
        throw new Error("Supabase public configuration is missing.");
    }

    const cookieStore = await cookies();

    return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL as string, env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string, {
        cookies: {
            getAll() {
                return cookieStore.getAll();
            },
            setAll(cookiesToSet) {
                try {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        cookieStore.set(name, value, options);
                    });
                } catch {
                    // Server Components cannot always mutate cookies; middleware refreshes the session.
                }
            }
        }
    });
}
