"use client";

import { useEffect, useMemo, useState } from "react";

import { Button } from "../../components/ui/button";
import { EmptyState, ErrorState, LoadingState, SuccessState } from "../../components/ui/states";
import { TextField } from "../../components/ui/text-field";

type Note = {
    body_markdown: string;
    id: string;
    life_area_id: string | null;
    title: string | null;
    updated_at: string;
};

type LinkState = { projectIds: string[]; taskIds: string[] };
type LinkCandidate = { id: string; label: string };
const newDraftKey = "omnis-note-draft:new";

/** Renders Knowledge Lite with Markdown editing, explicit save state, and local draft recovery. */
export default function KnowledgePage() {
    const [notes, setNotes] = useState<Note[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [title, setTitle] = useState("");
    const [body, setBody] = useState("");
    const [links, setLinks] = useState<LinkState>({ projectIds: [], taskIds: [] });
    const [taskCandidates, setTaskCandidates] = useState<LinkCandidate[]>([]);
    const [projectCandidates, setProjectCandidates] = useState<LinkCandidate[]>([]);
    const [draftFound, setDraftFound] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [status, setStatus] = useState("");

    const selectedNote = useMemo(() => notes.find((note) => note.id === selectedId) ?? null, [notes, selectedId]);
    const draftKey = selectedId ? `omnis-note-draft:${selectedId}` : newDraftKey;
    const dirty = selectedNote
        ? title !== (selectedNote.title ?? "") || body !== selectedNote.body_markdown
        : Boolean(title || body);

    async function loadLinkCandidates() {
        try {
            const [tasksResponse, projectsResponse] = await Promise.all([
                fetch("/api/v1/tasks?page=1&pageSize=100"),
                fetch("/api/v1/projects?page=1&pageSize=100")
            ]);
            const [tasksResult, projectsResult] = await Promise.all([tasksResponse.json(), projectsResponse.json()]);
            if (tasksResponse.ok) {
                setTaskCandidates(
                    (tasksResult.data ?? []).map((task: { id: string; title: string }) => ({
                        id: task.id,
                        label: task.title
                    }))
                );
            }
            if (projectsResponse.ok) {
                setProjectCandidates(
                    (projectsResult.data ?? []).map((project: { id: string; name: string }) => ({
                        id: project.id,
                        label: project.name
                    }))
                );
            }
        } catch {
            setError("Could not load link candidates.");
        }
    }

    async function loadNoteLinks(noteId: string) {
        try {
            const response = await fetch(`/api/v1/notes/${noteId}/links`);
            const result = await response.json();
            if (response.ok) setLinks(result.data ?? { projectIds: [], taskIds: [] });
        } catch {
            setError("Could not load Note links.");
        }
    }

    async function loadNotes() {
        setLoading(true);
        setError("");
        try {
            const response = await fetch("/api/v1/notes?page=1&pageSize=50");
            const result = await response.json();
            if (!response.ok) {
                setError(result.error?.message ?? "Could not load Notes.");
                return;
            }
            const loadedNotes = result.data ?? [];
            setNotes(loadedNotes);
            if (!selectedId && loadedNotes[0]) selectNote(loadedNotes[0]);
        } catch {
            setError("Could not connect. Try again.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void Promise.all([loadNotes(), loadLinkCandidates()]);
    }, []);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const draft = window.localStorage.getItem(draftKey);
        setDraftFound(Boolean(draft));
    }, [draftKey]);

    useEffect(() => {
        if (typeof window === "undefined" || !dirty) return;
        window.localStorage.setItem(draftKey, JSON.stringify({ body, title }));
    }, [body, dirty, draftKey, title]);

    useEffect(() => {
        if (!dirty) return;
        const warn = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = "";
        };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    function selectNote(note: Note) {
        setSelectedId(note.id);
        setTitle(note.title ?? "");
        setBody(note.body_markdown);
        setLinks({ projectIds: [], taskIds: [] });
        setStatus("");
        setDraftFound(Boolean(window.localStorage.getItem(`omnis-note-draft:${note.id}`)));
        void loadNoteLinks(note.id);
    }

    function startNewNote() {
        setSelectedId(null);
        setTitle("");
        setBody("");
        setLinks({ projectIds: [], taskIds: [] });
        setStatus("");
        setDraftFound(Boolean(window.localStorage.getItem(newDraftKey)));
    }

    function restoreDraft() {
        const raw = window.localStorage.getItem(draftKey);
        if (!raw) return;
        try {
            const draft = JSON.parse(raw) as { body?: string; title?: string };
            setTitle(draft.title ?? "");
            setBody(draft.body ?? "");
            setDraftFound(false);
            setStatus("Local draft restored.");
        } catch {
            window.localStorage.removeItem(draftKey);
            setDraftFound(false);
            setError("The local draft could not be restored.");
        }
    }

    async function persistLinks(noteId: string) {
        const response = await fetch(`/api/v1/notes/${noteId}/links`, {
            body: JSON.stringify(links),
            headers: { "Content-Type": "application/json" },
            method: "PUT"
        });
        if (!response.ok) {
            const result = await response.json();
            throw new Error(result.error?.message ?? "Could not save Note links.");
        }
    }

    async function saveNote() {
        setSaving(true);
        setError("");
        setStatus("Saving…");
        try {
            const response = await fetch(selectedId ? `/api/v1/notes/${selectedId}` : "/api/v1/notes", {
                body: JSON.stringify({ bodyMarkdown: body, title: title || null }),
                headers: { "Content-Type": "application/json" },
                method: selectedId ? "PATCH" : "POST"
            });
            const result = await response.json();
            if (!response.ok) {
                setError(result.error?.message ?? "Could not save Note.");
                setStatus("Save failed — local draft kept.");
                return;
            }
            const saved = result.data as Note;
            await persistLinks(saved.id);
            window.localStorage.removeItem(draftKey);
            setNotes((current) => [saved, ...current.filter((note) => note.id !== saved.id)]);
            setSelectedId(saved.id);
            setTitle(saved.title ?? "");
            setBody(saved.body_markdown);
            setDraftFound(false);
            setStatus("Saved.");
        } catch (saveError) {
            setError(saveError instanceof Error ? saveError.message : "Could not connect. Local draft kept.");
            setStatus("Save failed — local draft kept.");
        } finally {
            setSaving(false);
        }
    }

    async function deleteCurrentNote() {
        if (!selectedId || !window.confirm("Delete this Note? Linked Tasks and Projects will be kept.")) return;
        const response = await fetch(`/api/v1/notes/${selectedId}`, { method: "DELETE" });
        if (!response.ok) {
            setError("Could not delete Note.");
            return;
        }
        setNotes((current) => current.filter((note) => note.id !== selectedId));
        startNewNote();
        setStatus("Note deleted.");
    }

    function toggleLink(kind: keyof LinkState, id: string) {
        setLinks((current) => ({
            ...current,
            [kind]: current[kind].includes(id) ? current[kind].filter((value) => value !== id) : [...current[kind], id]
        }));
    }

    if (loading) return <LoadingState label="Loading Notes" />;
    if (error && notes.length === 0)
        return <ErrorState description={error} onAction={() => void loadNotes()} title="Knowledge unavailable" />;

    return (
        <div className="knowledge-page">
            <div className="knowledge-heading">
                <div>
                    <p className="eyebrow">Markdown notes</p>
                    <h1>Knowledge</h1>
                </div>
                <Button onClick={startNewNote}>New Note</Button>
            </div>
            {error ? (
                <p aria-live="assertive" className="ui-field-error">
                    {error}
                </p>
            ) : null}
            <div className="knowledge-layout">
                <aside aria-label="Notes" className="knowledge-list">
                    {notes.length === 0 ? (
                        <EmptyState description="Capture a Note or create one here." title="No Notes yet" />
                    ) : (
                        <ul role="list">
                            {notes.map((note) => (
                                <li key={note.id}>
                                    <button
                                        className={note.id === selectedId ? "knowledge-note-selected" : ""}
                                        onClick={() => selectNote(note)}
                                        type="button"
                                    >
                                        <strong>
                                            {note.title ||
                                                note.body_markdown.split(/\r?\n/).find(Boolean) ||
                                                "Untitled Note"}
                                        </strong>
                                        <span>{new Date(note.updated_at).toLocaleDateString()}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </aside>
                <section aria-labelledby="note-editor-heading" className="knowledge-editor">
                    <h2 id="note-editor-heading">{selectedNote ? "Edit Note" : "New Note"}</h2>
                    {draftFound ? (
                        <div className="knowledge-draft" role="status">
                            <span>Local draft found.</span>
                            <Button onClick={restoreDraft} variant="secondary">
                                Restore draft
                            </Button>
                        </div>
                    ) : null}
                    <TextField
                        id="note-title"
                        label="Title (optional)"
                        onChange={(event) => setTitle(event.target.value)}
                        placeholder="Title or use the first Markdown heading"
                        value={title}
                    />
                    <label className="ui-label" htmlFor="note-body">
                        Markdown body
                    </label>
                    <textarea
                        aria-describedby="note-save-status"
                        className="ui-input knowledge-body"
                        id="note-body"
                        onChange={(event) => setBody(event.target.value)}
                        placeholder="# Start writing"
                        value={body}
                    />
                    <p className="ui-field-message">
                        Markdown is stored as plain text and is never copied to linked records.
                    </p>
                    <fieldset className="knowledge-links">
                        <legend>Link this Note</legend>
                        <p className="ui-field-message">
                            Choose active Tasks and Projects owned by this account. Links store IDs only.
                        </p>
                        <div className="knowledge-link-columns">
                            <div>
                                <h3>Tasks</h3>
                                {taskCandidates.length === 0 ? (
                                    <p className="ui-field-message">No active Tasks.</p>
                                ) : (
                                    taskCandidates.map((candidate) => (
                                        <label className="knowledge-link-option" key={candidate.id}>
                                            <input
                                                checked={links.taskIds.includes(candidate.id)}
                                                onChange={() => toggleLink("taskIds", candidate.id)}
                                                type="checkbox"
                                            />
                                            {candidate.label}
                                        </label>
                                    ))
                                )}
                            </div>
                            <div>
                                <h3>Projects</h3>
                                {projectCandidates.length === 0 ? (
                                    <p className="ui-field-message">No active Projects.</p>
                                ) : (
                                    projectCandidates.map((candidate) => (
                                        <label className="knowledge-link-option" key={candidate.id}>
                                            <input
                                                checked={links.projectIds.includes(candidate.id)}
                                                onChange={() => toggleLink("projectIds", candidate.id)}
                                                type="checkbox"
                                            />
                                            {candidate.label}
                                        </label>
                                    ))
                                )}
                            </div>
                        </div>
                    </fieldset>
                    <p aria-live="polite" id="note-save-status" className="ui-field-message">
                        {status || (dirty ? "Unsaved changes" : "No unsaved changes")}
                    </p>
                    {status === "Saved." ? <SuccessState>{status}</SuccessState> : null}
                    <div className="knowledge-actions">
                        <Button disabled={saving || !body.trim()} onClick={() => void saveNote()}>
                            {saving ? "Saving…" : "Save Note"}
                        </Button>
                        {selectedId ? (
                            <Button onClick={() => void deleteCurrentNote()} variant="danger">
                                Delete Note
                            </Button>
                        ) : null}
                    </div>
                    {notes.length === 0 && !dirty ? (
                        <EmptyState
                            description="Write Markdown, then save your first Note."
                            title="Your editor is ready"
                        />
                    ) : null}
                </section>
            </div>
        </div>
    );
}
