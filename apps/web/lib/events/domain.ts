import type { EventCreateInput, EventUpdateInput } from "@omnis/api-contracts/event";

export type CalendarEvent = {
    description: string | null;
    end_at: string;
    id: string;
    life_area_id: string | null;
    location: string | null;
    start_at: string;
    title: string;
    type: "event";
};

export type CalendarTask = {
    due_at: string | null;
    id: string;
    scheduled_at: string;
    status: string;
    title: string;
    type: "task";
};

export type CalendarTimelineItem =
    (CalendarEvent & { hasOverlapWarning?: boolean }) | (CalendarTask & { hasOverlapWarning?: boolean });

/**
 * Checks the event interval using instants, not local clock strings.
 */
export function isValidEventWindow(startAt: string, endAt: string): boolean {
    return Date.parse(endAt) > Date.parse(startAt);
}

/**
 * Returns true only when two half-open event intervals overlap.
 */
export function eventsOverlap(
    first: Pick<CalendarEvent, "start_at" | "end_at">,
    second: Pick<CalendarEvent, "start_at" | "end_at">
): boolean {
    return (
        Date.parse(first.start_at) < Date.parse(second.end_at) && Date.parse(second.start_at) < Date.parse(first.end_at)
    );
}

/**
 * Marks overlap warnings without mutating or moving either Event.
 */
export function markEventOverlaps(events: CalendarEvent[]): CalendarEvent[] {
    return events.map((event, index) => ({
        ...event,
        hasOverlapWarning: events.some((other, otherIndex) => otherIndex !== index && eventsOverlap(event, other))
    }));
}

/**
 * Builds a mixed timeline while keeping overdue Tasks outside appointments.
 */
export function buildCalendarTimeline(events: CalendarEvent[], tasks: CalendarTask[], now = new Date().toISOString()) {
    const appointments = [
        ...markEventOverlaps(events),
        ...tasks.filter((task) => task.scheduled_at && Date.parse(task.scheduled_at) >= Date.parse(now))
    ].sort(
        (first, second) =>
            Date.parse(first.type === "event" ? first.start_at : first.scheduled_at) -
            Date.parse(second.type === "event" ? second.start_at : second.scheduled_at)
    );

    const overdueTasks = tasks.filter(
        (task) =>
            task.due_at && Date.parse(task.due_at) < Date.parse(now) && !["done", "cancelled"].includes(task.status)
    );

    return { appointments, overdueTasks };
}

/**
 * Formats a stored instant in the user's IANA timezone without changing the stored value.
 */
export function formatCalendarInstant(instant: string, timezone: string, options?: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: timezone,
        ...options
    }).format(new Date(instant));
}

export function toEventInsert(ownerId: string, input: EventCreateInput) {
    return {
        owner_id: ownerId,
        title: input.title,
        start_at: input.startAt,
        end_at: input.endAt,
        location: input.location,
        description: input.description,
        life_area_id: input.lifeAreaId,
        source_context: input.sourceContext
    };
}

export function toEventUpdate(input: EventUpdateInput) {
    return {
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.startAt === undefined ? {} : { start_at: input.startAt }),
        ...(input.endAt === undefined ? {} : { end_at: input.endAt }),
        ...(input.location === undefined ? {} : { location: input.location }),
        ...(input.description === undefined ? {} : { description: input.description }),
        ...(input.lifeAreaId === undefined ? {} : { life_area_id: input.lifeAreaId }),
        ...(input.sourceContext === undefined ? {} : { source_context: input.sourceContext })
    };
}
