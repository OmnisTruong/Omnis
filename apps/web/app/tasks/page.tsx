"use client";

import { useEffect, useState } from "react";

import { TaskDetailDialog } from "../../components/tasks/task-detail-dialog";
import { Button } from "../../components/ui/button";
import { EmptyState, ErrorState, LoadingState } from "../../components/ui/states";

const PAGE_SIZE = 20;

type Task = {
    description?: string | null;
    due_at: string | null;
    id: string;
    life_area_id?: string | null;
    priority: "low" | "normal" | "high";
    scheduled_at: string | null;
    status: string;
    title: string;
};

/**
 * Renders bounded Task management with URL-independent local filters and inline updates.
 *
 * @returns {JSX.Element} The Task list screen.
 */
export default function TasksPage() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [status, setStatus] = useState("");
    const [priority, setPriority] = useState("");
    const [search, setSearch] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);

    async function loadTasks() {
        setIsLoading(true);
        setErrorMessage("");
        const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
        if (status) params.set("status", status);
        if (priority) params.set("priority", priority);
        if (search.trim()) params.set("search", search.trim());

        try {
            const response = await fetch(`/api/v1/tasks?${params.toString()}`);
            const result = await response.json();
            if (!response.ok) {
                setErrorMessage(result.error?.message ?? "Could not load tasks.");
                return;
            }
            setTasks(result.data ?? []);
            setTotalPages(result.pagination?.totalPages ?? 0);
        } catch {
            setErrorMessage("Could not connect. Try again.");
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        void loadTasks();
    }, [page, priority, search, status]);

    async function updateTask(id: string, patch: { priority?: string; status?: string }) {
        const response = await fetch(`/api/v1/tasks/${id}`, {
            body: JSON.stringify(patch),
            headers: { "Content-Type": "application/json" },
            method: "PATCH"
        });
        if (response.ok) {
            setSuccessMessage("Task updated.");
            setTasks((current) => current.map((task) => task.id === id ? { ...task, ...patch } as Task : task));
        } else {
            setErrorMessage("Could not update task.");
        }
    }

    if (isLoading) return <LoadingState label="Loading tasks" />;
    if (errorMessage && tasks.length === 0) return <ErrorState description={errorMessage} onAction={() => void loadTasks()} title="Tasks unavailable" />;

    return (
        <>
            <header className="page-header">
                <div>
                    <p className="eyebrow">Act</p>
                    <h1>Việc</h1>
                    <p>Quản lý mọi Việc trong một danh sách rõ ràng.</p>
                </div>
            </header>
            <div className="task-filters" aria-label="Task filters">
                <label>Search<input onChange={(event) => { setPage(1); setSearch(event.target.value); }} placeholder="Search tasks" value={search} /></label>
                <label>Status<select onChange={(event) => { setPage(1); setStatus(event.target.value); }} value={status}><option value="">All</option><option value="inbox">Inbox</option><option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Done</option><option value="cancelled">Cancelled</option></select></label>
                <label>Priority<select onChange={(event) => { setPage(1); setPriority(event.target.value); }} value={priority}><option value="">All</option><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select></label>
            </div>
            {successMessage ? <p aria-live="polite" className="ui-field-message">{successMessage}</p> : null}
            {errorMessage ? <p aria-live="assertive" className="ui-field-error">{errorMessage}</p> : null}
            {tasks.length === 0 ? <EmptyState description="Try a different filter or capture a new task." title="No tasks found" /> : (
                <ul className="task-list" role="list">
                    {tasks.map((task) => (
                        <li className="task-item" key={task.id}>
                            <div className="task-main">
                                <button className="task-title-button" onClick={() => setSelectedTask(task)} type="button"><h2>{task.title}</h2></button>
                                <div className="task-dates">
                                    {task.scheduled_at ? <span>Planned: {new Date(task.scheduled_at).toLocaleString()}</span> : <span>Planned: Unscheduled</span>}
                                    {task.due_at ? <span>Due: {new Date(task.due_at).toLocaleString()}</span> : <span>Due: No deadline</span>}
                                </div>
                            </div>
                            <div className="task-inline-actions">
                                <label className="sr-only" htmlFor={`status-${task.id}`}>Status for {task.title}</label>
                                <select id={`status-${task.id}`} onChange={(event) => void updateTask(task.id, { status: event.target.value })} value={task.status}>
                                    <option value="todo">To do</option><option value="in_progress">In progress</option><option value="waiting">Waiting</option><option value="done">Done</option><option value="cancelled">Cancelled</option>
                                </select>
                                <label className="sr-only" htmlFor={`priority-${task.id}`}>Priority for {task.title}</label>
                                <select id={`priority-${task.id}`} onChange={(event) => void updateTask(task.id, { priority: event.target.value })} value={task.priority}>
                                    <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option>
                                </select>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            <TaskDetailDialog onClose={() => setSelectedTask(null)} onDeleted={() => { setTasks((current) => current.filter((task) => task.id !== selectedTask?.id)); setSelectedTask(null); }} onSaved={(updated) => { setTasks((current) => current.map((task) => task.id === updated.id ? { ...task, ...updated } : task)); }} task={selectedTask} />
            <div className="task-pagination" aria-label="Task pagination">
                <Button disabled={page <= 1} onClick={() => setPage((current) => current - 1)} variant="secondary">Previous</Button>
                <span>Page {page}{totalPages ? ` of ${totalPages}` : ""}</span>
                <Button disabled={totalPages === 0 || page >= totalPages} onClick={() => setPage((current) => current + 1)} variant="secondary">Next</Button>
            </div>
        </>
    );
}
