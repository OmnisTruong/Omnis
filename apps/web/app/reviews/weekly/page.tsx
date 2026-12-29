"use client";

import { useEffect, useState } from "react";

import { EmptyState, ErrorState, LoadingState } from "../../../components/ui/states";
import type { WeeklyReviewResponse } from "@omnis/api-contracts/review";

export default function WeeklyReviewPage() {
    const [data, setData] = useState<WeeklyReviewResponse | null>(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    async function loadReview() {
        setLoading(true);
        setError("");
        try {
            const response = await fetch("/api/v1/reviews/weekly");
            const result = await response.json();
            if (!response.ok) {
                setError(result.error?.message ?? "Could not load weekly review.");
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
        void loadReview();
    }, []);

    if (loading) return <LoadingState label="Loading weekly review" />;
    if (error && !data)
        return <ErrorState description={error} onAction={() => void loadReview()} title="Weekly review unavailable" />;
    if (!data) return null;

    return (
        <div className="review-page">
            <header className="page-header">
                <div>
                    <p className="eyebrow">Review · {data.range.timezone}</p>
                    <h1>Đánh giá tuần</h1>
                    <p>Tổng hợp những gì đang tiến triển và cần chú ý.</p>
                </div>
            </header>
            <p className="review-range">
                {data.range.startDate} – {data.range.endDate}
            </p>
            <ReviewSection
                title="Active Projects"
                items={data.activeProjects.map((project) => ({ id: project.id, title: project.name }))}
                empty="No active Projects."
            />
            <ReviewSection title="Overdue" items={data.overdue} empty="No overdue open Tasks." />
            <ReviewSection title="Unscheduled" items={data.unscheduled} empty="No unscheduled open Tasks." />
            <ReviewSection title="Completed this week" items={data.completed} empty="No Tasks completed this week." />
            <section className="review-section" aria-labelledby="activity-heading">
                <h2 id="activity-heading">Activity by Life Area</h2>
                {data.activityByLifeArea.length === 0 ? (
                    <EmptyState
                        description="Activity will appear as Tasks are completed or kept open."
                        title="No activity yet"
                    />
                ) : (
                    <ul className="review-list" role="list">
                        {data.activityByLifeArea.map((area) => (
                            <li className="review-item" key={area.lifeAreaId ?? "unassigned"}>
                                <div>
                                    <h3>{area.lifeAreaName}</h3>
                                    <p>
                                        {area.completedCount} completed · {area.openCount} open
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}

function ReviewSection({
    title,
    items,
    empty
}: {
    title: string;
    items: { id: string; title: string }[];
    empty: string;
}) {
    return (
        <section className="review-section" aria-labelledby={`${title}-heading`}>
            <h2 id={`${title}-heading`}>{title}</h2>
            {items.length === 0 ? (
                <EmptyState description={empty} title="Nothing here" />
            ) : (
                <ul className="review-list" role="list">
                    {items.map((item) => (
                        <li className="review-item" key={item.id}>
                            <div>
                                <span className="review-kind">Task</span>
                                <h3>{item.title}</h3>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
