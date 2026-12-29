import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { RecurringTasksForm } from "./recurring-tasks-form";

describe("Recurring Tasks form", () => {
    it("renders accessible recurrence form labels and bounded-generation guidance", () => {
        const html = renderToStaticMarkup(createElement(RecurringTasksForm));
        expect(html).toContain("Recurring Tasks");
        expect(html).toContain('for="recurring-task-title"');
        expect(html).toContain("Task title");
        expect(html).toContain('for="recurring-task-rule"');
        expect(html).toContain("Recurrence rule");
        expect(html).toContain("Local time");
        expect(html).toContain("Timezone");
        expect(html).toContain("Create recurring task");
        expect(html).toContain("Generate occurrences in a bounded date range.");
    });
});
