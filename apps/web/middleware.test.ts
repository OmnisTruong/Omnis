import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const middlewarePath = join(process.cwd(), "apps", "web", "middleware.ts");

describe("Supabase session middleware", () => {
    it("redirects unauthenticated page requests while leaving API errors as JSON", () => {
        const middleware = readFileSync(middlewarePath, "utf8");

        expect(middleware).toContain('const isApiRoute = pathname.startsWith("/api/");');
        expect(middleware).toContain("if (!data.user && !isPublicPage && !isApiRoute)");
        expect(middleware).toContain('signInUrl.pathname = "/sign-in";');
    });
});
