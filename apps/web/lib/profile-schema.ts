import { z } from "zod";

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must use HH:mm format.");

export const profileUpdateSchema = z
    .object({
        displayName: z.string().trim().min(1).max(120).optional(),
        locale: z.string().trim().min(2).max(20).optional(),
        timezone: z.string().trim().min(1).max(64).refine(isValidTimezone, "Invalid IANA timezone."),
        weekStartDay: z.number().int().min(0).max(6).optional(),
        defaultReminderTime: timeSchema.optional(),
        dailyReviewEnabled: z.boolean().optional()
    })
    .strict();

export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;

/**
 * Checks an IANA timezone using the runtime timezone database.
 *
 * @param {string} timezone - User-provided IANA timezone.
 * @returns {boolean} True when the runtime recognizes the timezone.
 */
export function isValidTimezone(timezone: string): boolean {
    try {
        Intl.DateTimeFormat(undefined, { timeZone: timezone }).format();
        return true;
    } catch {
        return false;
    }
}
