"use client";

import { useEffect, useState } from "react";

import { EmptyState, ErrorState, LoadingState } from "../components/ui/states";
import type { TodayResponse } from "@omnis/api-contracts/today";

function formatInstant(value: string, timezone: string) {
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short", timeZone: timezone }).format(
        new Date(value)
    );
}

export default function HomePage() {
    const [data, setData] = useState<TodayResponse | null>(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    async function loadToday() {
        setLoading(true);
        setError("");
        try {
            const response = await fetch("/api/v1/today");
            const result = await response.json();
            if (!response.ok) {
                setError(result.error?.message ?? "Could not load Today.");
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
        void loadToday();
    }, []);

    if (loading) return <LoadingState label="Loading Today" />;
    if (error && !data)
        return <ErrorState description={error} onAction={() => void loadToday()} title="Today unavailable" />;
    if (!data) return null;

    return (
        <div className="today-page">
            <header className="today-header page-header">
                <div>
                    <p className="eyebrow">Action view · {data.timezone}</p>
                    <h1>Chào buổi sáng</h1>
                    <p className="today-date">{data.date} · Trung tâm điều phối ngày hôm nay</p>
                </div>
            </header>
            {error ? (
                <p aria-live="assertive" className="ui-field-error">
                    {error}
                </p>
            ) : null}
            <section aria-labelledby="next-up-heading" className="today-section today-next-up">
                <div className="today-section-heading">
                    <div>
                        <p className="eyebrow">Tiếp theo</p>
                        <h2 id="next-up-heading">Next Up</h2>
                    </div>
                    {data.nextUp ? (
                        <time dateTime={data.nextUp.startAt}>{formatInstant(data.nextUp.startAt, data.timezone)}</time>
                    ) : null}
                </div>
                {data.nextUp ? (
                    <TodayItem item={data.nextUp} timezone={data.timezone} />
                ) : (
                    <EmptyState description="Nothing else is scheduled today." title="Your day is open" />
                )}
            </section>
            <TodayList
                heading="Today's agenda"
                id="agenda-heading"
                items={data.agenda}
                timezone={data.timezone}
                empty="No Events or scheduled Tasks today."
            />
            <TodayList
                heading="Overdue"
                id="overdue-heading"
                items={data.overdueTasks}
                timezone={data.timezone}
                empty="No overdue open Tasks."
            />
            <TodayList
                heading="Important unscheduled"
                id="important-heading"
                items={data.importantUnscheduled}
                timezone={data.timezone}
                empty="No high-priority unscheduled Tasks."
            />
            <section aria-labelledby="counts-heading" className="today-section today-counts">
                <h2 id="counts-heading">At a glance</h2>
                <div className="today-count-grid">
                    <a href="/inbox">
                        <strong>{data.inboxCount}</strong>
                        <span>Inbox items</span>
                    </a>
                    <a href="/projects">
                        <strong>{data.activeProjectCount}</strong>
                        <span>Active Projects</span>
                    </a>
                </div>
            </section>
        </div>
    );
}

type Item = TodayResponse["agenda"][number];

function TodayList({
    empty,
    heading,
    id,
    items,
    timezone
}: {
    empty: string;
    heading: string;
    id: string;
    items: Item[];
    timezone: string;
}) {
    return (
        <section aria-labelledby={id} className="today-section">
            <h2 id={id}>{heading}</h2>
            {items.length === 0 ? (
                <EmptyState description={empty} title="Nothing here" />
            ) : (
                <ul className="today-list" role="list">
                    {items.map((item) => (
                        <li key={`${item.type}-${item.id}`}>
                            <TodayItem item={item} timezone={timezone} />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

function TodayItem({ item, timezone }: { item: Item; timezone: string }) {
    return (
        <article className="today-item">
            <div>
                <span className="today-kind">{item.type === "event" ? "Event" : "Task"}</span>
                <h3>{item.title}</h3>
            </div>
            <time dateTime={item.startAt}>{formatInstant(item.startAt, timezone)}</time>
        </article>
    );
}
