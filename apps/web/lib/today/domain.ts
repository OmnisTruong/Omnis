import type { TodayItem } from "@omnis/api-contracts/today";

type EventRecord = { end_at: string; id: string; start_at: string; title: string };
type TaskRecord = {
    due_at: string | null;
    id: string;
    priority: string;
    scheduled_at: string | null;
    status: string;
    title: string;
};

const closedStatuses = new Set(["done", "cancelled"]);

/** Converts an instant to the user's local calendar date without mutating the instant. */
export function localDateForInstant(value: string, timezone: string): string {
    const parts = new Intl.DateTimeFormat("en-CA", {
        day: "2-digit",
        month: "2-digit",
        timeZone: timezone,
        year: "numeric"
    }).formatToParts(new Date(value));
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
}

/** Returns UTC boundaries for one local date using an IANA timezone. */
export function localDayRange(date: string, timezone: string): { from: string; to: string } {
    const probe = new Date(`${date}T12:00:00Z`);
    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        Number.isNaN(probe.getTime()) ||
        localDateForInstant(probe.toISOString(), timezone) !== date
    ) {
        throw new Error("INVALID_LOCAL_DATE");
    }

    const findBoundary = (localDate: string): Date => {
        const guess = new Date(`${localDate}T00:00:00Z`);
        for (let offsetMinutes = -1_440; offsetMinutes <= 1_440; offsetMinutes += 1) {
            const candidate = new Date(guess.getTime() + offsetMinutes * 60_000);
            const parts = new Intl.DateTimeFormat("en-CA", {
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                month: "2-digit",
                second: "2-digit",
                timeZone: timezone,
                year: "numeric"
            }).formatToParts(candidate);
            const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
            if (
                `${values.year}-${values.month}-${values.day}` === localDate &&
                (values.hour === "00" || values.hour === "24" || values.hour === "12") &&
                values.minute === "00" &&
                values.second === "00" &&
                (values.dayPeriod === "a.m." || values.dayPeriod === undefined)
            ) {
                return candidate;
            }
        }
        throw new Error("LOCAL_BOUNDARY_NOT_FOUND");
    };

    const nextDate = new Date(`${date}T12:00:00Z`);
    nextDate.setUTCDate(nextDate.getUTCDate() + 1);
    const next = nextDate.toISOString().slice(0, 10);
    return { from: findBoundary(date).toISOString(), to: findBoundary(next).toISOString() };
}

/** Builds an action-oriented Today model from bounded, owner-scoped records. */
export function buildTodayModel(
    events: EventRecord[],
    tasks: TaskRecord[],
    now: string,
    timezone: string,
    date: string
) {
    const range = localDayRange(date, timezone);
    const nowMs = Date.parse(now);
    const agenda: TodayItem[] = [
        ...events
            .filter((event) => event.start_at < range.to && event.end_at > range.from)
            .map((event) => ({
                endAt: event.end_at,
                id: event.id,
                priority: null,
                startAt: event.start_at,
                status: null,
                title: event.title,
                type: "event" as const
            })),
        ...tasks
            .filter((task) => task.scheduled_at && task.scheduled_at >= range.from && task.scheduled_at < range.to)
            .map((task) => ({
                endAt: null,
                id: task.id,
                priority: task.priority,
                startAt: task.scheduled_at as string,
                status: task.status,
                title: task.title,
                type: "task" as const
            }))
    ].sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt) || a.id.localeCompare(b.id));

    const overdueTasks = tasks
        .filter((task) => task.due_at && Date.parse(task.due_at) < nowMs && !closedStatuses.has(task.status))
        .sort((a, b) => Date.parse(a.due_at as string) - Date.parse(b.due_at as string) || a.id.localeCompare(b.id))
        .map((task) => taskItem(task, task.due_at as string));
    const importantUnscheduled = tasks
        .filter((task) => task.priority === "high" && !task.scheduled_at && !closedStatuses.has(task.status))
        .sort((a, b) => Date.parse(a.due_at ?? now) - Date.parse(b.due_at ?? now) || a.id.localeCompare(b.id))
        .map((task) => taskItem(task, task.due_at ?? now));
    const nextUp = agenda.find((item) => Date.parse(item.startAt) >= nowMs) ?? null;
    return { date, timezone, nextUp, agenda, overdueTasks, importantUnscheduled };
}

function taskItem(task: TaskRecord, startAt: string): TodayItem {
    return {
        endAt: null,
        id: task.id,
        priority: task.priority,
        startAt,
        status: task.status,
        title: task.title,
        type: "task"
    };
}
