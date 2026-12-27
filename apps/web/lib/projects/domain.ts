export interface ProjectProgress {
    completedTasks: number;
    percentage: number;
    totalTasks: number;
}

/**
 * Calculates visible derived Project progress from Task counts.
 *
 * @param {number} completedTasks - Number of done Tasks.
 * @param {number} totalTasks - Number of non-deleted Tasks.
 * @returns {ProjectProgress} Counts and a rounded percentage.
 */
export function calculateProjectProgress(completedTasks: number, totalTasks: number): ProjectProgress {
    if (totalTasks <= 0) {
        return { completedTasks: 0, percentage: 0, totalTasks: 0 };
    }

    const safeCompleted = Math.min(Math.max(completedTasks, 0), totalTasks);
    return {
        completedTasks: safeCompleted,
        percentage: Math.round((safeCompleted / totalTasks) * 100),
        totalTasks
    };
}
