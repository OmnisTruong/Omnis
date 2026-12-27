import type { TaskPriority, TaskStatus } from "@omnis/api-contracts/task";

export interface TaskRecord {
    completedAt: string | null;
    createdAt: string;
    deletedAt: string | null;
    description: string | null;
    dueAt: string | null;
    estimatedMinutes: number | null;
    id: string;
    lifeAreaId: string | null;
    ownerId: string;
    priority: TaskPriority;
    scheduledAt: string | null;
    sourceContext: Record<string, unknown> | null;
    status: TaskStatus;
    title: string;
    updatedAt: string;
}

/**
 * Creates a captured Task with the safe Quick Add defaults.
 *
 * @param {{ id: string; ownerId: string; title: string; now: string; priority?: TaskPriority; status?: TaskStatus }} input - Task identity and defaults.
 * @returns {TaskRecord} A new Task record.
 */
export function createTaskRecord(input: {
    id: string;
    now: string;
    ownerId: string;
    priority?: TaskPriority;
    status?: TaskStatus;
    title: string;
}): TaskRecord {
    return {
        completedAt: null,
        createdAt: input.now,
        deletedAt: null,
        description: null,
        dueAt: null,
        estimatedMinutes: null,
        id: input.id,
        lifeAreaId: null,
        ownerId: input.ownerId,
        priority: input.priority ?? "normal",
        scheduledAt: null,
        sourceContext: null,
        status: input.status ?? "inbox",
        title: input.title,
        updatedAt: input.now
    };
}

/**
 * Applies a status transition while preserving the completion invariant.
 *
 * @param {TaskRecord} task - Existing Task.
 * @param {TaskStatus} status - New status.
 * @param {string} now - Current ISO instant.
 * @returns {TaskRecord} Updated Task.
 */
export function transitionTask(task: TaskRecord, status: TaskStatus, now: string): TaskRecord {
    return {
        ...task,
        completedAt: status === "done" ? task.completedAt ?? now : null,
        status,
        updatedAt: now
    };
}

/**
 * Calculates overdue without mutating status or priority.
 *
 * @param {TaskRecord} task - Task to inspect.
 * @param {string} now - Current ISO instant.
 * @returns {boolean} True when an open Task has a past due date.
 */
export function isTaskOverdue(task: TaskRecord, now: string): boolean {
    if (task.deletedAt !== null || task.dueAt === null || task.status === "done" || task.status === "cancelled") {
        return false;
    }

    return Date.parse(task.dueAt) < Date.parse(now);
}

/**
 * Checks whether a record belongs to the authenticated owner.
 *
 * @param {TaskRecord} task - Task record.
 * @param {string} ownerId - Authenticated owner ID.
 * @returns {boolean} True only for the same owner.
 */
export function ownsTask(task: TaskRecord, ownerId: string): boolean {
    return task.ownerId === ownerId;
}
