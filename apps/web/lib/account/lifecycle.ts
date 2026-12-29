export const ACCOUNT_AUDIT_ACTIONS = ["export", "delete"] as const;

type AccountAuditAction = (typeof ACCOUNT_AUDIT_ACTIONS)[number];

/** Builds the allowlisted, content-free audit payload for account lifecycle events. */
export function buildAccountAuditEvent(
    ownerId: string,
    action: string
): { ownerId: string; action: AccountAuditAction } {
    if (!ACCOUNT_AUDIT_ACTIONS.includes(action as AccountAuditAction)) {
        throw new Error("AUDIT_ACTION_INVALID");
    }
    return { ownerId, action: action as AccountAuditAction };
}
