"use client";

import { useEffect, useMemo, useState } from "react";

import { EmptyState, ErrorState, LoadingState } from "../../components/ui/states";

const views = ["agenda", "month", "week"] as const;
type View = (typeof views)[number];
type CalendarItem = {
    description?: string | null;
    end_at?: string;
    hasOverlapWarning?: boolean;
    id: string;
    location?: string | null;
    scheduled_at?: string;
    start_at?: string;
    status?: string;
    title: string;
    type: "event" | "task";
};
type CalendarData = { appointments: CalendarItem[]; overdueTasks: CalendarItem[]; range: { from: string; to: string } };

function formatInstant(value: string | undefined) {
    return value ? new Date(value).toLocaleString() : "Unscheduled";
}

export default function CalendarPage() {
    const [view, setView] = useState<View>("agenda");
    const [anchor, setAnchor] = useState(new Date().toISOString().slice(0, 10));
    const [data, setData] = useState<CalendarData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadCalendar() {
        setLoading(true);
        setError("");
        try {
            const response = await fetch(`/api/v1/calendar/${view}?date=${anchor}`);
            const result = await response.json();
            if (!response.ok) {
                setError(result.error?.message ?? "Could not load calendar.");
                return;
            }
            setData(result.data);
        } catch {
            setError("Could not connect. Try again.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void loadCalendar();
    }, [anchor, view]);

    const heading = useMemo(
        () => new Date(`${anchor}T00:00:00`).toLocaleDateString(undefined, { dateStyle: "full" }),
        [anchor]
    );
    if (loading) return <LoadingState label="Loading calendar" />;
    if (error && !data)
        return <ErrorState description={error} onAction={() => void loadCalendar()} title="Calendar unavailable" />;
    const appointments = data?.appointments ?? [];
    const overdueTasks = data?.overdueTasks ?? [];

    return (
        <div className="calendar-page">
            <header className="page-header">
                <div>
                    <p className="eyebrow">Plan</p>
                    <h1>Lịch</h1>
                    <p>Xem Sự kiện và Việc đã lên lịch.</p>
                </div>
            </header>
            <div className="calendar-toolbar" aria-label="Calendar controls">
                <div role="tablist" aria-label="Calendar view">
                    {views.map((option) => (
                        <button
                            aria-selected={option === view}
                            className={option === view ? "calendar-view-active" : ""}
                            key={option}
                            onClick={() => setView(option)}
                            role="tab"
                            type="button"
                        >
                            {option[0].toUpperCase() + option.slice(1)}
                        </button>
                    ))}
                </div>
                <label>
                    Date
                    <input
                        aria-label="Calendar date"
                        onChange={(event) => setAnchor(event.target.value)}
                        type="date"
                        value={anchor}
                    />
                </label>
            </div>
            <p className="calendar-range">{heading}</p>
            {error ? (
                <p aria-live="assertive" className="ui-field-error">
                    {error}
                </p>
            ) : null}
            {overdueTasks.length > 0 ? (
                <section aria-labelledby="overdue-heading" className="calendar-section calendar-overdue">
                    <h2 id="overdue-heading">Overdue Tasks</h2>
                    <Timeline items={overdueTasks} />
                </section>
            ) : null}
            <section aria-labelledby="appointments-heading" className="calendar-section">
                <h2 id="appointments-heading">Appointments</h2>
                {appointments.length === 0 ? (
                    <EmptyState
                        description="Create an Event or schedule a Task to see it here."
                        title="Nothing scheduled"
                    />
                ) : (
                    <Timeline items={appointments} />
                )}
            </section>
        </div>
    );
}

function Timeline({ items }: { items: CalendarItem[] }) {
    return (
        <ul className="calendar-timeline" role="list">
            {items.map((item) => {
                const start = item.type === "event" ? item.start_at : item.scheduled_at;
                return (
                    <li className="calendar-item" key={`${item.type}-${item.id}`}>
                        <div>
                            <span className="calendar-kind">{item.type === "event" ? "Event" : "Task"}</span>
                            <h3>{item.title}</h3>
                            <p>
                                {formatInstant(start)}
                                {item.end_at ? ` – ${formatInstant(item.end_at)}` : ""}
                            </p>
                            {item.location ? <p>{item.location}</p> : null}
                            {item.description ? <p>{item.description}</p> : null}
                        </div>
                        {item.hasOverlapWarning ? (
                            <p aria-label="Overlap warning" className="calendar-warning">
                                Overlap warning
                            </p>
                        ) : null}
                    </li>
                );
            })}
        </ul>
    );
}
