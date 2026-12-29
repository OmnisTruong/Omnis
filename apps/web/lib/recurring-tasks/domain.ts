import type { RecurringTaskRule } from "@omnis/api-contracts/recurring-task";

export interface RecurringTaskSeries {
    id: string;
    ownerId: string;
    title: string;
    rule: RecurringTaskRule;
    startOn: string;
    endOn?: string;
    localTime: string;
    timezone: string;
}

export interface RecurringTaskOccurrenceCandidate {
    occurrenceKey: string;
    localDate: string;
    localTime: string;
    status: "scheduled" | "skipped";
    scheduledAt: string | null;
}

/**
 * Builds the stable local identity for a recurrence occurrence.
 *
 * @param {string} localDate - Local calendar date in YYYY-MM-DD format.
 * @param {string} localTime - Local 24-hour time in HH:mm format.
 * @param {string} timezone - IANA timezone identifier.
 * @returns {string} Canonical occurrence key.
 */
export function canonicalOccurrenceKey(localDate: string, localTime: string, timezone: string): string {
    assertDate(localDate);
    assertTime(localTime);
    assertTimezone(timezone);
    return `${localDate}T${localTime}@${timezone}`;
}

/**
 * Generates the recurrence candidates within an inclusive local-date range.
 *
 * @param {RecurringTaskSeries} series - Stored recurrence series.
 * @param {string} from - Inclusive range start.
 * @param {string} to - Inclusive range end.
 * @returns {RecurringTaskOccurrenceCandidate[]} Matching local occurrence candidates.
 */
export function generateOccurrenceCandidates(
    series: RecurringTaskSeries,
    from: string,
    to: string
): RecurringTaskOccurrenceCandidate[] {
    assertDate(from);
    assertDate(to);
    assertDate(series.startOn);
    if (series.endOn) {
        assertDate(series.endOn);
    }
    assertTime(series.localTime);
    assertTimezone(series.timezone);
    if (from > to) {
        throw new Error("INVALID_DATE_RANGE");
    }

    const first = from > series.startOn ? from : series.startOn;
    const last = series.endOn && series.endOn < to ? series.endOn : to;
    if (first > last) {
        return [];
    }

    const start = parseDate(first);
    const end = parseDate(last);
    const seriesStart = parseDate(series.startOn);
    const candidates: RecurringTaskOccurrenceCandidate[] = [];

    for (let day = start; day <= end; day = addDays(day, 1)) {
        if (!matchesRule(series.rule, seriesStart, day)) {
            continue;
        }
        const localDate = formatDate(day);
        const scheduledAt = resolveLocalTime(localDate, series.localTime, series.timezone);
        candidates.push({
            occurrenceKey: `${localDate}T${series.localTime}@${series.timezone}`,
            localDate,
            localTime: series.localTime,
            status: scheduledAt ? "scheduled" : "skipped",
            scheduledAt
        });
    }

    return candidates;
}

function matchesRule(rule: RecurringTaskRule, start: Date, day: Date): boolean {
    const daysSinceStart = Math.round((day.getTime() - start.getTime()) / 86_400_000);
    if (daysSinceStart < 0) {
        return false;
    }
    if (rule.kind === "daily") {
        return daysSinceStart % rule.interval === 0;
    }
    if (rule.kind === "weekdays") {
        return rule.weekdays.includes(day.getUTCDay());
    }
    if (rule.kind === "weekly") {
        return day.getUTCDay() === start.getUTCDay() && Math.floor(daysSinceStart / 7) % rule.interval === 0;
    }
    return day.getUTCDate() === start.getUTCDate();
}

function resolveLocalTime(localDate: string, localTime: string, timezone: string): string | null {
    const [year, month, date] = localDate.split("-").map(Number);
    const [hour, minute] = localTime.split(":").map(Number);
    const target = Date.UTC(year, month - 1, date, hour, minute);
    const offsets = new Set<number>();
    for (let delta = -36; delta <= 36; delta += 3) {
        const sample = new Date(target + delta * 3_600_000);
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: timezone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
        }).formatToParts(sample);
        const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
        offsets.add(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day), Number(values.hour), Number(values.minute)) - sample.getTime());
    }

    const matches: number[] = [];
    for (const offset of offsets) {
        const instant = target - offset;
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: timezone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
        }).formatToParts(new Date(instant));
        const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
        if (
            Number(values.year) === year && Number(values.month) === month && Number(values.day) === date &&
            Number(values.hour) === hour && Number(values.minute) === minute
        ) {
            matches.push(instant);
        }
    }

    if (matches.length === 0) {
        return null;
    }
    return new Date(Math.min(...matches)).toISOString();
}

function assertDate(value: string): void {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || formatDate(parseDate(value)) !== value) {
        throw new Error("INVALID_DATE");
    }
}

function assertTime(value: string): void {
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) {
        throw new Error("INVALID_LOCAL_TIME");
    }
}

function assertTimezone(value: string): void {
    try {
        new Intl.DateTimeFormat("en", { timeZone: value });
    } catch {
        throw new Error("INVALID_TIMEZONE");
    }
}

function parseDate(value: string): Date {
    return new Date(`${value}T00:00:00.000Z`);
}

function addDays(value: Date, amount: number): Date {
    return new Date(value.getTime() + amount * 86_400_000);
}

function formatDate(value: Date): string {
    return value.toISOString().slice(0, 10);
}
