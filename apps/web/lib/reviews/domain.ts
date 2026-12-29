import { localDateForInstant, localDayRange } from "../today/domain";

export type ReviewTaskRecord = {
    completed_at: string | null;
    due_at: string | null;
    id: string;
    life_area_id: string | null;
    life_area_name?: string | null;
    priority: string;
    scheduled_at: string | null;
    status: string;
    title: string;
};

const closedStatuses = new Set(["done", "cancelled"]);

/** Returns the inclusive local week start and exclusive local week end for an anchor date. */
export function localWeekRange(date: string, timezone: string, weekStartDay: number) {
    if (!Number.isInteger(weekStartDay) || weekStartDay < 0 || weekStartDay > 6) throw new Error("INVALID_WEEK_START");
    const anchor = new Date(`${date}T12:00:00Z`);
    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        Number.isNaN(anchor.getTime()) ||
        localDateForInstant(anchor.toISOString(), timezone) !== date
    ) {
        throw new Error("INVALID_LOCAL_DATE");
    }
    const weekdayName = new Intl.DateTimeFormat("en-US", { timeZone: timezone, weekday: "short" }).format(anchor);
    const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekdayName);
    const dayOffset = (weekday - weekStartDay + 7) % 7;
    const start = new Date(anchor);
    start.setUTCDate(start.getUTCDate() - dayOffset);
    const startDate = start.toISOString().slice(0, 10);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);
    const endDate = end.toISOString().slice(0, 10);
    return { startDate, endDate, ...localDayRange(startDate, timezone), weekStartDay };
}

/** Builds daily and weekly task classifications without changing source records. */
export function classifyReviewTasks(tasks: ReviewTaskRecord[], range: { from: string; to: string }, now: string) {
    const isOpen = (task: ReviewTaskRecord) => !closedStatuses.has(task.status);
    const inRange = (value: string | null) => value !== null && value >= range.from && value < range.to;
    const completed = tasks.filter((task) => task.completed_at && inRange(task.completed_at));
    const open = tasks.filter((task) => isOpen(task) && task.scheduled_at && inRange(task.scheduled_at));
    const overdue = tasks.filter(
        (task) => isOpen(task) && task.due_at !== null && Date.parse(task.due_at) < Date.parse(now)
    );
    const rescheduleCandidates = tasks.filter(
        (task) => isOpen(task) && task.scheduled_at !== null && task.scheduled_at < range.from
    );
    return { completed, open, overdue, rescheduleCandidates };
}

/** Groups completed and open weekly records by Life Area with an explicit unassigned bucket. */
export function groupLifeAreaActivity(tasks: ReviewTaskRecord[]) {
    const groups = new Map<
        string,
        { lifeAreaId: string | null; lifeAreaName: string; completedCount: number; openCount: number }
    >();
    for (const task of tasks) {
        const key = task.life_area_id ?? "unassigned";
        const current = groups.get(key) ?? {
            completedCount: 0,
            lifeAreaId: task.life_area_id,
            lifeAreaName: task.life_area_name ?? "Unassigned",
            openCount: 0
        };
        if (task.status === "done") current.completedCount += 1;
        else if (!closedStatuses.has(task.status)) current.openCount += 1;
        groups.set(key, current);
    }
    return [...groups.values()].sort((a, b) => a.lifeAreaName.localeCompare(b.lifeAreaName));
}
