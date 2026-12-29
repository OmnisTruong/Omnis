import type { DeliveryState, ReminderStatus } from "@omnis/api-contracts/reminder";

export const MAX_DELIVERY_ATTEMPTS = 5;
export const RETRY_BASE_DELAY_MS = 30_000;
export const RETRY_MAX_DELAY_MS = 15 * 60_000;

/**
 * Builds a stable one-time occurrence key from the authoritative reminder instant.
 *
 * @param {string} reminderId - Reminder identifier.
 * @param {string} remindAt - ISO reminder instant.
 * @returns {string} Stable occurrence key.
 */
export function reminderOccurrenceKey(reminderId: string, remindAt: string): string {
    return `${reminderId}:${new Date(remindAt).toISOString()}`;
}

/**
 * Calculates bounded retry delay for a delivery attempt.
 *
 * @param {number} attemptCount - Number of attempts already made.
 * @param {number} randomValue - Random value in [0, 1), injectable for tests.
 * @returns {number} Delay in milliseconds.
 */
export function retryDelayMs(attemptCount: number, randomValue = 0.5): number {
    const exponential = Math.min(RETRY_MAX_DELAY_MS, RETRY_BASE_DELAY_MS * 2 ** Math.max(0, attemptCount - 1));
    const jitter = 0.75 + Math.min(1, Math.max(0, randomValue)) * 0.5;
    return Math.min(RETRY_MAX_DELAY_MS, Math.round(exponential * jitter));
}

/**
 * Returns whether a delivery state can be retried.
 *
 * @param {DeliveryState} state - Current delivery state.
 * @param {number} attemptCount - Attempts already used.
 * @returns {boolean} Whether a bounded retry is allowed.
 */
export function canRetryDelivery(state: DeliveryState, attemptCount: number): boolean {
    return (
        (state === "pending" || state === "retryable_failed" || state === "processing") &&
        attemptCount < MAX_DELIVERY_ATTEMPTS
    );
}

/**
 * Validates reminder lifecycle transitions.
 *
 * @param {ReminderStatus} current - Current status.
 * @param {ReminderStatus} next - Requested status.
 * @returns {boolean} Whether the transition is legal.
 */
export function canTransitionReminder(current: ReminderStatus, next: ReminderStatus): boolean {
    if (current === next) return true;
    return current === "scheduled" && (next === "cancelled" || next === "fired");
}

/**
 * Computes the next local-time daily review occurrence without changing stored instants.
 *
 * @param {Date} now - Current instant.
 * @param {string} timezone - IANA timezone.
 * @param {string} localTime - HH:mm profile setting.
 * @returns {{ localDate: string; scheduledFor: string }} Daily review occurrence.
 */
export function dailyReviewOccurrence(now: Date, timezone: string, localTime: string) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        day: "2-digit",
        month: "2-digit",
        timeZone: timezone,
        year: "numeric"
    }).formatToParts(now);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const localDate = `${values.year}-${values.month}-${values.day}`;
    const [hour, minute] = localTime.split(":").map(Number);
    const target = new Date(now);
    const currentLocal = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: timezone
    }).format(now);
    const [currentHour, currentMinute] = currentLocal.split(":").map(Number);
    const offsetMinutes = Math.round(
        (target.getTime() -
            Date.parse(
                `${localDate}T${String(currentHour).padStart(2, "0")}:${String(currentMinute).padStart(2, "0")}:00Z`
            )) /
            60000
    );
    target.setTime(
        Date.parse(`${localDate}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00Z`) +
            offsetMinutes * 60_000
    );
    return { localDate, scheduledFor: target.toISOString() };
}
