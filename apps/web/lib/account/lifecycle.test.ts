import { describe, expect, it } from "vitest";

import { ACCOUNT_AUDIT_ACTIONS, buildAccountAuditEvent } from "./lifecycle";

describe("account lifecycle audit", () => {
    it("allows only non-sensitive lifecycle actions", () => {
        expect(ACCOUNT_AUDIT_ACTIONS).toEqual(["export", "delete"]);
        expect(buildAccountAuditEvent("owner-1", "export")).toEqual({ ownerId: "owner-1", action: "export" });
        expect(JSON.stringify(buildAccountAuditEvent("owner-1", "delete"))).not.toMatch(
            /password|token|cookie|body|content/i
        );
    });

    it("rejects private-content action labels", () => {
        expect(() => buildAccountAuditEvent("owner-1", "private-content")).toThrow("AUDIT_ACTION_INVALID");
    });
});
