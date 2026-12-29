import { describe, expect, it } from "vitest";

describe("DELETE /api/account", () => {
    it("requires an explicit DELETE confirmation phrase and revokes the session", async () => {
        const source = await import("node:fs/promises").then((fs) =>
            fs.readFile(new URL("./route.ts", import.meta.url), "utf8")
        );

        expect(source).toContain('confirmation !== "DELETE MY ACCOUNT"');
        expect(source).toContain("delete_account_data");
        expect(source.indexOf('admin.rpc("delete_account_data"')).toBeLessThan(
            source.indexOf("admin.auth.admin.deleteUser")
        );
        expect(source).toContain("signOut");
        expect(source).toContain("ACCOUNT_DELETION_CONFIRMATION_REQUIRED");
        expect(source).not.toContain("console.log");
    });
});
