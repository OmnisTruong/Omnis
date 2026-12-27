import { z } from "zod";

const publicEnvSchema = z.object({
    NEXT_PUBLIC_APP_NAME: z.string().min(1).default("Omnis"),
    NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional()
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

/**
 * Validates browser-safe environment variables once at the application boundary.
 *
 * @returns {PublicEnv} Parsed public environment values.
 */
export function getPublicEnv(): PublicEnv {
    return publicEnvSchema.parse({
        NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
        NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    });
}

/**
 * Returns whether the Supabase public configuration is complete.
 *
 * @param {PublicEnv} env - Parsed public environment values.
 * @returns {boolean} True when both public Supabase values are available.
 */
export function hasSupabaseConfig(env: PublicEnv): boolean {
    return Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
