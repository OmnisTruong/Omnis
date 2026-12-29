export type ExportRecord = Record<string, unknown>;

export type ExportData = {
    profiles: ExportRecord[];
    lifeAreas: ExportRecord[];
    tasks: ExportRecord[];
    notes: ExportRecord[];
    events: ExportRecord[];
    reminders: ExportRecord[];
    projects: ExportRecord[];
};

export type ExportBundle = {
    schemaVersion: 1;
    exportedAt: string;
    ownerId: string;
    data: ExportData;
};

/** Builds a portable export after verifying every record belongs to the session owner. */
export function buildExportBundle(ownerId: string, data: ExportData): ExportBundle {
    const records = Object.values(data).flat();
    const profileBelongsToOwner = data.profiles.every((record) => record.id === ownerId);
    if (
        !profileBelongsToOwner ||
        records.some((record) => typeof record.owner_id === "string" && record.owner_id !== ownerId)
    ) {
        throw new Error("EXPORT_OWNERSHIP_INVALID");
    }

    return {
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        ownerId,
        data
    };
}
