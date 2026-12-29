"use client";

import { useEffect, useState } from "react";

import { InboxProcessDialog } from "../../components/inbox/inbox-process-dialog";
import { Button } from "../../components/ui/button";
import { EmptyState, ErrorState, LoadingState } from "../../components/ui/states";

type InboxTask = {
    id: string;
    priority: string;
    source_context: Record<string, unknown> | null;
    title: string;
};

/**
 * Renders the Inbox saved view over Tasks with processing actions.
 *
 * @returns {JSX.Element} The accessible Inbox processing screen.
 */
export default function InboxPage() {
    const [tasks, setTasks] = useState<InboxTask[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [selectedTask, setSelectedTask] = useState<InboxTask | null>(null);

    async function loadInbox() {
        setIsLoading(true);
        setErrorMessage("");
        try {
            const response = await fetch("/api/v1/inbox");
            const result = await response.json();
            if (!response.ok) {
                setErrorMessage(result.error?.message ?? "Could not load Inbox.");
                return;
            }
            setTasks(result.data ?? []);
        } catch {
            setErrorMessage("Could not connect. Try again.");
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        void loadInbox();
    }, []);

    async function processTask(id: string, status: "todo" | "in_progress" | "cancelled") {
        setSuccessMessage("");
        const response = await fetch(`/api/v1/inbox/${id}`, {
            body: JSON.stringify({ status }),
            headers: { "Content-Type": "application/json" },
            method: "PATCH"
        });
        if (response.ok) {
            setSuccessMessage(
                status === "todo" ? "Task promoted." : status === "in_progress" ? "Task started." : "Task cancelled."
            );
            setTasks((current) => current.filter((task) => task.id !== id));
        } else {
            setErrorMessage("Could not process Inbox item.");
        }
    }

    async function deleteInboxTask(id: string) {
        const response = await fetch(`/api/v1/inbox/${id}`, { method: "DELETE" });
        if (response.ok) {
            setSuccessMessage("Inbox item deleted.");
            setTasks((current) => current.filter((task) => task.id !== id));
        } else {
            setErrorMessage("Could not delete Inbox item.");
        }
    }

    if (isLoading) {
        return <LoadingState label="Loading Inbox" />;
    }

    if (errorMessage && tasks.length === 0) {
        return <ErrorState description={errorMessage} onAction={() => void loadInbox()} title="Inbox unavailable" />;
    }

    return (
        <>
            <header className="page-header">
                <div>
                    <p className="eyebrow">Capture → Organize</p>
                    <h1>Inbox</h1>
                    <p>Những nội dung cần được xử lý tiếp.</p>
                </div>
            </header>
            {successMessage ? (
                <p aria-live="polite" className="ui-field-message">
                    {successMessage}
                </p>
            ) : null}
            {errorMessage ? (
                <p aria-live="assertive" className="ui-field-error">
                    {errorMessage}
                </p>
            ) : null}
            <InboxProcessDialog
                item={selectedTask}
                onClose={() => setSelectedTask(null)}
                onDeleted={() => {
                    setTasks((current) => current.filter((task) => task.id !== selectedTask?.id));
                    setSelectedTask(null);
                }}
                onPromoted={() => {
                    setTasks((current) => current.filter((task) => task.id !== selectedTask?.id));
                    setSelectedTask(null);
                }}
            />
            {tasks.length === 0 ? (
                <EmptyState
                    description="Quick captures that need processing will appear here."
                    title="Inbox is clear"
                />
            ) : (
                <ul className="inbox-list" role="list">
                    {tasks.map((task) => (
                        <li className="inbox-item" key={task.id}>
                            <div>
                                <h2>{task.title}</h2>
                                <p className="ui-field-message">Priority: {task.priority}</p>
                                {task.source_context ? (
                                    <p className="ui-field-message">Captured from existing context</p>
                                ) : null}
                            </div>
                            <div className="inbox-actions">
                                <Button onClick={() => setSelectedTask(task)} variant="primary">
                                    Xử lý
                                </Button>
                                <Button onClick={() => void processTask(task.id, "todo")} variant="secondary">
                                    Promote
                                </Button>
                                <Button onClick={() => void processTask(task.id, "in_progress")} variant="secondary">
                                    Start
                                </Button>
                                <Button onClick={() => void processTask(task.id, "cancelled")} variant="ghost">
                                    Cancel
                                </Button>
                                <Button onClick={() => void deleteInboxTask(task.id)} variant="danger">
                                    Delete
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}
