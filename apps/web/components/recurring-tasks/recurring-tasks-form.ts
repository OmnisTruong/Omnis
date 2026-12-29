"use client";

import { createElement, useState, type ChangeEvent, type FormEvent } from "react";

const defaultTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

/**
 * Renders the owner-facing recurrence series form.
 *
 * @returns {React.ReactElement} Accessible recurrence form.
 */
export function RecurringTasksForm() {
    const [title, setTitle] = useState("");
    const [rule, setRule] = useState("daily");
    const [startOn, setStartOn] = useState("");
    const [localTime, setLocalTime] = useState("09:00");
    const [timezone, setTimezone] = useState(defaultTimezone);
    const [message, setMessage] = useState<string | null>(null);

    async function createSeries(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setMessage(null);
        const response = await fetch("/api/v1/recurring-tasks", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ title, rule: rule === "monthly" ? { kind: rule } : { kind: rule, interval: 1 }, startOn, localTime, timezone })
        });
        setMessage(response.ok ? "Recurring task created." : "Could not create recurring task.");
    }

    const field = (id: string, label: string, value: string, onChange: (event: ChangeEvent<HTMLInputElement>) => void, type = "text") =>
        createElement("label", { className: "ui-field", htmlFor: id },
            createElement("span", { className: "ui-label" }, label),
            createElement("input", { className: "ui-input", id, type, value, onChange, required: true })
        );

    return createElement("main", { className: "page-stack", "aria-labelledby": "recurring-tasks-heading" },
        createElement("header", { className: "page-heading" },
            createElement("div", null,
                createElement("p", { className: "eyebrow" }, "Plan"),
                createElement("h1", { id: "recurring-tasks-heading" }, "Recurring Tasks"),
                createElement("p", null, "Create a series, then edit or cancel one occurrence without changing its siblings.")
            )
        ),
        createElement("section", { className: "panel", "aria-labelledby": "recurring-task-form-heading" },
            createElement("h2", { id: "recurring-task-form-heading" }, "New series"),
            createElement("form", { className: "form-stack", onSubmit: createSeries },
                field("recurring-task-title", "Task title", title, (event) => setTitle(event.target.value)),
                createElement("label", { className: "ui-field", htmlFor: "recurring-task-rule" },
                    createElement("span", { className: "ui-label" }, "Recurrence rule"),
                    createElement("select", { className: "ui-input", id: "recurring-task-rule", value: rule, onChange: (event: ChangeEvent<HTMLSelectElement>) => setRule(event.target.value) },
                        createElement("option", { value: "daily" }, "Daily"),
                        createElement("option", { value: "weekdays" }, "Selected weekdays"),
                        createElement("option", { value: "weekly" }, "Weekly"),
                        createElement("option", { value: "monthly" }, "Monthly")
                    )
                ),
                field("recurring-task-start", "Start date", startOn, (event) => setStartOn(event.target.value), "date"),
                field("recurring-task-time", "Local time", localTime, (event) => setLocalTime(event.target.value), "time"),
                field("recurring-task-timezone", "Timezone", timezone, (event) => setTimezone(event.target.value)),
                createElement("p", null, "Generate occurrences in a bounded date range."),
                createElement("button", { className: "ui-button", type: "submit" }, "Create recurring task"),
                message ? createElement("p", { role: "status" }, message) : null
            )
        )
    );
}
