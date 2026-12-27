import { createBrowserClient } from "@supabase/ssr";

import { getPublicEnv, hasSupabaseConfig } from "../env";

/**
 * Creates the browser Supabase client when public configuration is available.
 *
 * @returns {ReturnType<typeof createBrowserClient> | null} Browser client or null in an unconfigured shell.
 */
export function createSupabaseBrowserClient() {
    const env = getPublicEnv();

    if (!hasSupabaseConfig(env)) {
        return null;
    }

    return createBrowserClient(env.NEXT_PUBLIC_SUPABASE_URL as string, env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string);
}
