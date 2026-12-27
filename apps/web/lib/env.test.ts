import { describe, expect, it } from "vitest";

import { getPublicEnv, hasSupabaseConfig } from "./env";

describe("public environment", () => {
    it("does not report Supabase as configured when public values are absent", () => {
        const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const originalKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
        delete process.env.NEXT_PUBLIC_SUPABASE_URL;
        delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

        expect(hasSupabaseConfig(getPublicEnv())).toBe(false);

        if (originalUrl === undefined) {
            delete process.env.NEXT_PUBLIC_SUPABASE_URL;
        } else {
            process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
        }

        if (originalKey === undefined) {
            delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
        } else {
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalKey;
        }
    });

    it("never exposes a service role environment variable", () => {
        expect(Object.keys(getPublicEnv())).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    });
});
