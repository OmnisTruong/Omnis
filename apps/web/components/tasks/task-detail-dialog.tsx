"use client";

import { useEffect, useState } from "react";

import { Button } from "../ui/button";

type TaskValue = {
    description?: string | null;
    due_at?: string | null;
    id: string;
    life_area_id?: string | null;
    priority: "low" | "normal" | "high";
    scheduled_at?: string | null;
    status: string;
    title: string;
};

type TaskDetailDialogProps = {
    onDeleted: () => void;
    onSaved: (task: TaskValue) => void;
    onClose: () => void;
    task: TaskValue | null;
};

export function TaskDetailDialog({ onClose, onDeleted, onSaved, task }: TaskDetailDialogProps) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [status, setStatus] = useState("todo");
    const [priority, setPriority] = useState("normal");
    const [lifeAreaId, setLifeAreaId] = useState("");
    const [scheduledAt, setScheduledAt] = useState("");
    const [dueAt, setDueAt] = useState("");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!task) return;
        setTitle(task.title);
        setDescription(task.description ?? "");
        setStatus(task.status);
        setPriority(task.priority);
        setLifeAreaId(task.life_area_id ?? "");
        setScheduledAt(toLocalInput(task.scheduled_at));
        setDueAt(toLocalInput(task.due_at));
        setError("");
    }, [task]);

    useEffect(() => {
        if (!task) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [onClose, task]);

    if (!task) return null;
    const currentTask = task;

    async function save() {
        setSaving(true);
        setError("");
        try {
            const response = await fetch(`/api/v1/tasks/${currentTask.id}`, {
                body: JSON.stringify({
                    description,
                    dueAt: fromLocalInput(dueAt),
                    lifeAreaId: lifeAreaId || undefined,
                    priority,
                    scheduledAt: fromLocalInput(scheduledAt),
                    status,
                    title
                }),
                headers: { "Content-Type": "application/json" },
                method: "PATCH"
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error?.message ?? "Could not save task.");
            onSaved(result.data as TaskValue);
            onClose();
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not save task.");
        } finally {
            setSaving(false);
        }
    }

    async function remove() {
        setSaving(true);
        setError("");
        try {
            const response = await fetch(`/api/v1/tasks/${currentTask.id}`, { method: "DELETE" });
            if (!response.ok) throw new Error("Could not delete task.");
            onDeleted();
            onClose();
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not delete task.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div aria-modal="true" className="dialog-backdrop" role="dialog" aria-labelledby="task-detail-heading">
            <div className="dialog-panel">
                <div className="dialog-heading"><div><p className="eyebrow">Task detail</p><h2 id="task-detail-heading">Chỉnh sửa Việc</h2></div><Button onClick={onClose} variant="ghost">Close</Button></div>
                <label className="ui-field" htmlFor="task-title">Title<input className="ui-input" id="task-title" onChange={(event) => setTitle(event.target.value)} value={title} /></label>
                <label className="ui-field" htmlFor="task-description">Description<textarea className="ui-input" id="task-description" onChange={(event) => setDescription(event.target.value)} value={description} /></label>
                <div className="dialog-grid"><label className="ui-field" htmlFor="task-status">Status<select className="ui-input" id="task-status" onChange={(event) => setStatus(event.target.value)} value={status}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="waiting">Waiting</option><option value="done">Done</option><option value="cancelled">Cancelled</option></select></label><label className="ui-field" htmlFor="task-priority">Priority<select className="ui-input" id="task-priority" onChange={(event) => setPriority(event.target.value)} value={priority}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select></label></div>
                <label className="ui-field" htmlFor="task-area">Life Area ID<input className="ui-input" id="task-area" onChange={(event) => setLifeAreaId(event.target.value)} value={lifeAreaId} /></label>
                <div className="dialog-grid"><label className="ui-field" htmlFor="task-scheduled">Scheduled at<input className="ui-input" id="task-scheduled" onChange={(event) => setScheduledAt(event.target.value)} type="datetime-local" value={scheduledAt} /></label><label className="ui-field" htmlFor="task-due">Deadline<input className="ui-input" id="task-due" onChange={(event) => setDueAt(event.target.value)} type="datetime-local" value={dueAt} /></label></div>
                {error ? <p aria-live="assertive" className="ui-field-error">{error}</p> : null}
                <div className="dialog-actions"><Button disabled={saving} onClick={() => void remove()} variant="danger">Delete</Button><Button disabled={saving} onClick={onClose} variant="secondary">Cancel</Button><Button disabled={saving} onClick={() => void save()}>{saving ? "Saving..." : "Save"}</Button></div>
            </div>
        </div>
    );
}

function toLocalInput(value?: string | null) {
    return value ? value.slice(0, 16) : "";
}

function fromLocalInput(value: string) {
    return value ? new Date(value).toISOString() : undefined;
}
