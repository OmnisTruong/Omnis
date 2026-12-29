import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const appSource = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");

describe("Android daily companion shell", () => {
    it("uses the four planned navigation destinations", () => {
        expect(appSource).toContain('["Today", "Inbox", "Calendar", "More"]');
    });

    it("connects Today, Inbox, task updates and reminders through existing APIs", () => {
        expect(appSource).toContain("/api/v1/today");
        expect(appSource).toContain("/api/v1/inbox");
        expect(appSource).toContain("/api/v1/tasks/");
        expect(appSource).toContain("/api/v1/reminders");
        expect(appSource).toContain("Retry");
    });

    it("keeps Quick Add persistent and accessible", () => {
        expect(appSource).toContain("Open Quick Add");
        expect(appSource).toContain("Quick Add opened");
        expect(appSource).toContain("visible={isQuickAddOpen}");
    });

    it("uses accessible navigation semantics", () => {
        expect(appSource).toContain('accessibilityRole="tablist"');
        expect(appSource).toContain('accessibilityRole="tab"');
        expect(appSource).toContain("accessibilityState={{ selected: isActive }}");
    });

    it("keeps interactive targets at least 44 points high", () => {
        expect(appSource).toContain("minHeight: 44");
        expect(appSource).toContain("minHeight: 48");
        expect(appSource).toContain("minHeight: 56");
    });

    it("renders a fetch-backed Calendar agenda with distinct Event and Task labels", () => {
        expect(appSource).toContain("/api/v1/calendar/agenda");
        expect(appSource).toContain("Overdue Tasks");
        expect(appSource).toContain('item.type === "event" ? "Event" : "Task"');
    });

    it("does not request device permissions during startup", () => {
        expect(appSource).not.toContain("requestPermissionsAsync");
        expect(appSource).not.toContain("requestNotificationPermissions");
    });
});
