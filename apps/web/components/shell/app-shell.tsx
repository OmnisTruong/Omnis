"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";

import { Button } from "../ui/button";
import { TextField } from "../ui/text-field";

type CaptureType = "task" | "note" | "event" | "reminder";

const navigationItems = [
    { href: "/", label: "Today" },
    { href: "/inbox", label: "Inbox" },
    { href: "/tasks", label: "Tasks" },
    { href: "/projects", label: "Projects" },
    { href: "/calendar", label: "Calendar" },
    { href: "/knowledge", label: "Knowledge" },
    { href: "/areas", label: "Areas" }
];

/**
 * Provides the shared navigation, utilities and content frame for Web routes.
 *
 * @param {{ children: ReactNode }} props - Route content rendered in the shell.
 * @returns {JSX.Element} The responsive application shell.
 */
export function AppShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
    const [captureType, setCaptureType] = useState<CaptureType>("task");
    const [captureTitle, setCaptureTitle] = useState("");
    const [captureBody, setCaptureBody] = useState("");
    const [captureTime, setCaptureTime] = useState("");
    const [captureStatus, setCaptureStatus] = useState<string>("");
    const [isCaptureSubmitting, setIsCaptureSubmitting] = useState(false);
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        if (isQuickAddOpen) {
            dialogRef.current?.focus();
        }
    }, [isQuickAddOpen]);

    async function submitCapture(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsCaptureSubmitting(true);
        setCaptureStatus("");

        const idempotencyKey = `capture-${crypto.randomUUID()}`;
        const input =
            captureType === "task"
                ? { type: "task", title: captureTitle, idempotencyKey }
                : captureType === "note"
                  ? { type: "note", title: captureTitle || undefined, body: captureBody, idempotencyKey }
                  : captureType === "event"
                    ? { type: "event", title: captureTitle, startAt: captureTime, idempotencyKey }
                    : { type: "reminder", message: captureTitle, remindAt: captureTime, idempotencyKey };

        try {
            const response = await fetch("/api/v1/capture", {
                body: JSON.stringify(input),
                headers: { "Content-Type": "application/json" },
                method: "POST"
            });
            const result = await response.json();

            if (!response.ok) {
                setCaptureStatus(result.error?.message ?? "Could not save capture.");
                return;
            }

            setCaptureStatus(result.replay ? "Already saved." : "Saved.");
            setCaptureTitle("");
            setCaptureBody("");
            setCaptureTime("");
        } catch {
            setCaptureStatus("Could not connect. Try again.");
        } finally {
            setIsCaptureSubmitting(false);
        }
    }

    /**
     * Closes Quick Add when the user presses Escape.
     *
     * @param {KeyboardEvent<HTMLDialogElement>} event - Dialog keyboard event.
     * @returns {void} No return value.
     */
    function handleDialogKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
        if (event.key === "Escape") {
            setIsQuickAddOpen(false);
        }
    }

    return (
        <div className="app-shell">
            <aside className="app-sidebar" aria-label="Primary navigation">
                <Link className="app-brand" href="/">
                    <span aria-hidden="true">O</span>
                    <span>Omnis</span>
                </Link>
                <nav>
                    <ul className="app-nav-list">
                        {navigationItems.map((item) => {
                            const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

                            return (
                                <li key={item.href}>
                                    <Link
                                        aria-current={isActive ? "page" : undefined}
                                        className={isActive ? "app-nav-link app-nav-link-active" : "app-nav-link"}
                                        href={item.href}
                                    >
                                        {item.label}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
                <Link className="app-settings-link" href="/settings">
                    Settings
                </Link>
            </aside>

            <div className="app-main-column">
                <header className="app-header">
                    <form action="/search" className="app-search" role="search">
                        <label className="sr-only" htmlFor="global-search">
                            Search Omnis
                        </label>
                        <input
                            id="global-search"
                            name="q"
                            placeholder="Search tasks, projects, notes..."
                            type="search"
                        />
                    </form>
                    <Button onClick={() => setIsQuickAddOpen(true)}>Quick Add</Button>
                </header>

                <nav className="app-mobile-nav" aria-label="Primary navigation mobile">
                    {navigationItems.slice(0, 4).map((item) => {
                        const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

                        return (
                            <Link
                                aria-current={isActive ? "page" : undefined}
                                className={isActive ? "app-mobile-link app-mobile-link-active" : "app-mobile-link"}
                                href={item.href}
                                key={item.href}
                            >
                                {item.label}
                            </Link>
                        );
                    })}
                    <Link className="app-mobile-link" href="/settings">
                        More
                    </Link>
                </nav>

                <main className="app-content">{children}</main>
            </div>

            {isQuickAddOpen ? (
                <dialog
                    aria-labelledby="quick-add-heading"
                    className="quick-add-dialog"
                    onKeyDown={handleDialogKeyDown}
                    ref={dialogRef}
                    tabIndex={-1}
                    open
                >
                    <div className="quick-add-panel">
                        <div className="quick-add-heading">
                            <div>
                                <p className="eyebrow">Capture</p>
                                <h2 id="quick-add-heading">Quick Add</h2>
                            </div>
                            <Button
                                aria-label="Close Quick Add"
                                onClick={() => setIsQuickAddOpen(false)}
                                variant="ghost"
                            >
                                Close
                            </Button>
                        </div>
                        <form onSubmit={submitCapture}>
                            <fieldset className="quick-add-types">
                                <legend>Record type</legend>
                                {(["task", "note", "event", "reminder"] as CaptureType[]).map((type) => (
                                    <Button
                                        key={type}
                                        onClick={() => setCaptureType(type)}
                                        type="button"
                                        variant={captureType === type ? "primary" : "secondary"}
                                    >
                                        {type[0].toUpperCase() + type.slice(1)}
                                    </Button>
                                ))}
                            </fieldset>
                            {captureType === "note" ? (
                                <>
                                    <TextField
                                        id="quick-add-title"
                                        label="Title (optional)"
                                        onChange={(event) => setCaptureTitle(event.target.value)}
                                        placeholder="Optional heading"
                                        value={captureTitle}
                                    />
                                    <label className="ui-label" htmlFor="quick-add-body">
                                        Note body
                                    </label>
                                    <textarea
                                        className="ui-input"
                                        id="quick-add-body"
                                        onChange={(event) => setCaptureBody(event.target.value)}
                                        placeholder="Write a note"
                                        value={captureBody}
                                    />
                                </>
                            ) : (
                                <TextField
                                    id="quick-add-title"
                                    label={captureType === "reminder" ? "Message" : "Title"}
                                    onChange={(event) => setCaptureTitle(event.target.value)}
                                    placeholder={
                                        captureType === "reminder"
                                            ? "What should we remember?"
                                            : "What do you want to remember?"
                                    }
                                    value={captureTitle}
                                />
                            )}
                            {captureType === "event" || captureType === "reminder" ? (
                                <TextField
                                    id="quick-add-time"
                                    label={captureType === "event" ? "Start time" : "Reminder time"}
                                    onChange={(event) => setCaptureTime(event.target.value)}
                                    type="datetime-local"
                                    value={captureTime}
                                />
                            ) : null}
                            <details className="quick-add-advanced">
                                <summary>Optional context</summary>
                                <p>Life Area and Project context can be added after capture.</p>
                            </details>
                            {captureStatus ? (
                                <p aria-live="polite" className="ui-field-message">
                                    {captureStatus}
                                </p>
                            ) : null}
                            <div className="quick-add-actions">
                                <Button onClick={() => setIsQuickAddOpen(false)} type="button" variant="ghost">
                                    Cancel
                                </Button>
                                <Button disabled={isCaptureSubmitting} type="submit">
                                    {isCaptureSubmitting ? "Saving..." : "Save"}
                                </Button>
                            </div>
                        </form>
                    </div>
                </dialog>
            ) : null}
        </div>
    );
}
