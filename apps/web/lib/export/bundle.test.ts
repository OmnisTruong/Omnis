import { describe, expect, it } from "vitest";

import { buildExportBundle } from "./bundle";

describe("buildExportBundle", () => {
    it("builds a versioned owner-scoped JSON bundle without secrets", () => {
        const bundle = buildExportBundle("owner-1", {
            profiles: [{ id: "owner-1", display_name: "A" }],
            tasks: [{ id: "task-1", owner_id: "owner-1", title: "Ship" }],
            notes: [],
            events: [],
            reminders: [],
            projects: [],
            lifeAreas: []
        });

        expect(bundle).toEqual({
            schemaVersion: 1,
            exportedAt: expect.any(String),
            ownerId: "owner-1",
            data: expect.objectContaining({ tasks: [{ id: "task-1", owner_id: "owner-1", title: "Ship" }] })
        });
        expect(JSON.stringify(bundle)).not.toContain("service_role");
        expect(JSON.stringify(bundle)).not.toContain("access_token");
    });

    it("rejects records belonging to another owner", () => {
        expect(() =>
            buildExportBundle("owner-1", {
                profiles: [],
                tasks: [{ id: "task-1", owner_id: "owner-2", title: "Private" }],
                notes: [],
                events: [],
                reminders: [],
                projects: [],
                lifeAreas: []
            })
        ).toThrow("EXPORT_OWNERSHIP_INVALID");
    });
});
