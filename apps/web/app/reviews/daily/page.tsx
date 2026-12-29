"use client";

import { useEffect, useState } from "react";

import { EmptyState, ErrorState, LoadingState, SuccessState } from "../../../components/ui/states";
import type { DailyReviewResponse } from "@omnis/api-contracts/review";

export default function DailyReviewPage() {
    const [data, setData] = useState<DailyReviewResponse | null>(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [notice, setNotice] = useState("");
    const [actionTaskId, setActionTaskId] = useState<string | null>(null);

    async function loadReview() {
        setLoading(true);
        setError("");
        setNotice("");
        try {
            const response = await fetch("/api/v1/reviews/daily");
            const result = await response.json();
            if (!response.ok) {
                setError(result.error?.message ?? "Could not load daily review.");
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

    if (loading) return <LoadingState label="Loading daily review" />;
    if (error && !data)
        return <ErrorState description={error} onAction={() => void loadReview()} title="Daily review unavailable" />;
    if (!data) return null;

    async function moveToTomorrow(taskId: string, title: string) {
        if (!window.confirm(`Move “${title}” to tomorrow?`)) return;
        setActionTaskId(taskId);
        setError("");
        setNotice("");
        try {
            const response = await fetch("/api/v1/reviews/daily/reschedule-tomorrow", {
                body: JSON.stringify({ confirmed: true, taskId }),
                headers: { "Content-Type": "application/json" },
                method: "POST"
            });
            const result = await response.json();
            if (!response.ok) {
                setError(result.error?.message ?? "Could not reschedule Task.");
                return;
            }
            setNotice("Task moved to tomorrow.");
            await loadReview();
        } catch {
            setError("Could not connect. Try again.");
        } finally {
            setActionTaskId(null);
        }
    }

    return (
        <div className="review-page">
            <header className="page-header">
                <div>
                    <p className="eyebrow">Review · {data.range.timezone}</p>
                    <h1>Đánh giá ngày</h1>
                    <p>Nhìn lại hôm nay và quyết định bước tiếp theo.</p>
                </div>
            </header>
            <p className="review-range">{data.range.startDate} · review your day without changing it</p>
            {notice ? <SuccessState>{notice}</SuccessState> : null}
            {error ? (
                <p aria-live="assertive" className="ui-field-error">
                    {error}
                </p>
            ) : null}
            <ReviewSection
                title="Completed today"
                items={data.completed}
                empty="No Tasks completed in this local day."
            />
            <ReviewSection title="Open today" items={data.open} empty="No scheduled open Tasks today." />
            <ReviewSection title="Overdue" items={data.overdue} empty="No overdue open Tasks." />
            <ReviewSection
                title="Reschedule candidates"
                items={data.rescheduleCandidates}
                empty="No past scheduled Tasks need review."
                action="Move to tomorrow"
                actionTaskId={actionTaskId}
                onAction={moveToTomorrow}
            />
        </div>
    );
}

type ReviewItem = DailyReviewResponse["completed"][number];

function ReviewSection({
    title,
    items,
    empty,
    action,
    actionTaskId,
    onAction
}: {
    title: string;
    items: ReviewItem[];
    empty: string;
    action?: string;
    actionTaskId?: string | null;
    onAction?: (taskId: string, title: string) => void;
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
                            {action && onAction ? (
                                <button
                                    disabled={actionTaskId === item.id}
                                    type="button"
                                    onClick={() => onAction(item.id, item.title)}
                                >
                                    {actionTaskId === item.id ? "Moving…" : action}
                                </button>
                            ) : null}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
