import { describe, expect, it } from "vitest";

import { GET } from "./route";

describe("GET /api/health", () => {
    it("returns safe readiness data without secrets", async () => {
        const response = await GET();
        const body = await response.json();

        expect(response.status).toBe(200);
        expect(body.status).toBe("ok");
        expect(body).not.toHaveProperty("serviceRoleKey");
        expect(body).not.toHaveProperty("anonKey");
    });
});
