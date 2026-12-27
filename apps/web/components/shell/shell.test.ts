import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const webAppPath = join(process.cwd(), "apps", "web", "app");

const primaryRoutes = [
    ["/", "Today"],
    ["/inbox", "Inbox"],
    ["/tasks", "Tasks"],
    ["/projects", "Projects"],
    ["/calendar", "Calendar"],
    ["/knowledge", "Knowledge"],
    ["/areas", "Life Areas"],
    ["/settings", "Settings"],
    ["/search", "Search"]
] as const;

describe("Web application shell", () => {
    it("has a direct page entry for every primary route", () => {
        primaryRoutes.forEach(([route]) => {
            const relativePath = route === "/" ? "page.tsx" : `${route.slice(1)}/page.tsx`;

            expect(existsSync(join(webAppPath, relativePath))).toBe(true);
        });
    });

    it("keeps Today as the default landing page", () => {
        const homePage = readFileSync(join(webAppPath, "page.tsx"), "utf8");

        expect(homePage).toContain('title="Today"');
    });

    it("keeps Quick Add and search in the shared shell", () => {
        const shell = readFileSync(join(process.cwd(), "apps", "web", "components", "shell", "app-shell.tsx"), "utf8");

        expect(shell).toContain("Quick Add");
        expect(shell).toContain('role="search"');
        expect(shell).toContain('action="/search"');
        expect(shell).toContain('href="/settings"');
    });

    it("provides framework loading and error boundaries", () => {
        expect(existsSync(join(webAppPath, "loading.tsx"))).toBe(true);
        expect(existsSync(join(webAppPath, "error.tsx"))).toBe(true);
    });

    it("does not add specialist dashboards to the Areas placeholder", () => {
        const areasPage = readFileSync(join(webAppPath, "areas", "page.tsx"), "utf8");

        expect(areasPage).toContain("Specialist dashboards are not configured in P0");
    });
});
