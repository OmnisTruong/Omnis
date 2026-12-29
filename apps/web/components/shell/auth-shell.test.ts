import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const shellPath = join(process.cwd(), "apps", "web", "components", "shell", "app-shell.tsx");

describe("authenticated app shell", () => {
    it("loads the authenticated profile and signs out through the API", () => {
        const shell = readFileSync(shellPath, "utf8");

        expect(shell).toContain('fetch("/api/me")');
        expect(shell).toContain('fetch("/api/auth/sign-out"');
        expect(shell).toContain('method: "POST"');
        expect(shell).toContain("display_name");
    });
});
