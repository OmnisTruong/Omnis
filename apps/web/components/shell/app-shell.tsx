"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";

import { Button } from "../ui/button";
import { TextField } from "../ui/text-field";

type CaptureType = "task" | "note" | "event" | "reminder";

type NavigationItem = { href: string; icon: string; label: string };

const navigationItems: NavigationItem[] = [
    { href: "/", icon: "today", label: "Tổng quan" },
    { href: "/inbox", icon: "inbox", label: "Inbox" },
    { href: "/tasks", icon: "check_box", label: "Việc" },
    { href: "/recurring-tasks", icon: "repeat", label: "Lặp lại" },
    { href: "/projects", icon: "folder_open", label: "Dự án" },
    { href: "/calendar", icon: "calendar_month", label: "Lịch" },
    { href: "/knowledge", icon: "description", label: "Ghi chú" },
    { href: "/reviews/daily", icon: "rate_review", label: "Đánh giá" },
    { href: "/finance", icon: "account_balance_wallet", label: "Tài chính" }
];

const areaItems = [
    { href: "/areas#work", key: "work", label: "Công việc" },
    { href: "/areas#learning", key: "learning", label: "Học tập" },
    { href: "/areas#health", key: "health", label: "Sức khỏe" },
    { href: "/areas#finance", key: "finance", label: "Tài chính" },
    { href: "/areas#family", key: "family", label: "Mối quan hệ" },
    { href: "/areas#home", key: "home", label: "Nhà cửa" },
    { href: "/areas#personal", key: "personal", label: "Giải trí & trải nghiệm" }
];

/** Provides shared navigation, search, responsive layout, and Quick Add capture behavior. */
export function AppShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
    const [captureType, setCaptureType] = useState<CaptureType>("task");
    const [captureTitle, setCaptureTitle] = useState("");
    const [captureBody, setCaptureBody] = useState("");
    const [captureTime, setCaptureTime] = useState("");
    const [captureStatus, setCaptureStatus] = useState("");
    const [isCaptureSubmitting, setIsCaptureSubmitting] = useState(false);
    const [displayName, setDisplayName] = useState("Omnis user");
    const [isSigningOut, setIsSigningOut] = useState(false);
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        if (isQuickAddOpen) dialogRef.current?.focus();
    }, [isQuickAddOpen]);

    useEffect(() => {
        if (pathname === "/sign-in" || pathname === "/sign-up") return;

        void fetch("/api/me")
            .then(async (response) => {
                if (!response.ok) return null;
                const result = (await response.json()) as { data?: { display_name?: string | null } };
                return result.data?.display_name ?? null;
            })
            .then((name) => {
                if (name) setDisplayName(name);
            })
            .catch(() => undefined);
    }, [pathname]);

    async function signOut() {
        setIsSigningOut(true);
        try {
            await fetch("/api/auth/sign-out", { method: "POST" });
        } finally {
            window.location.assign("/sign-in");
        }
    }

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
                setCaptureStatus(result.error?.message ?? "Không thể lưu nội dung.");
                return;
            }
            setCaptureStatus(result.replay ? "Nội dung đã được lưu trước đó." : "Đã lưu.");
            setCaptureTitle("");
            setCaptureBody("");
            setCaptureTime("");
        } catch {
            setCaptureStatus("Không thể kết nối. Hãy thử lại.");
        } finally {
            setIsCaptureSubmitting(false);
        }
    }

    /** Closes Quick Add when Escape is pressed. */
    function handleDialogKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
        if (event.key === "Escape") setIsQuickAddOpen(false);
    }

    if (pathname === "/sign-in" || pathname === "/sign-up") return <>{children}</>;

    const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

    return (
        <div className="app-shell">
            <aside className="app-sidebar" aria-label="Điều hướng chính">
                <Link className="app-brand" href="/">
                    <span aria-hidden="true" className="app-brand-mark">
                        <span className="material-symbols-outlined">blur_on</span>
                    </span>
                    <span className="app-brand-name">Omnis</span>
                    <span className="app-version">v3.0</span>
                </Link>
                <nav>
                    <p className="app-nav-heading">Điều hướng</p>
                    <ul className="app-nav-list">
                        {navigationItems.map((item) => (
                            <li key={item.href}>
                                <Link
                                    aria-current={isActive(item.href) ? "page" : undefined}
                                    className={
                                        isActive(item.href) ? "app-nav-link app-nav-link-active" : "app-nav-link"
                                    }
                                    href={item.href}
                                >
                                    <span aria-hidden="true" className="material-symbols-outlined">
                                        {item.icon}
                                    </span>
                                    <span>{item.label}</span>
                                    {item.href === "/inbox" ? <span className="app-nav-count">28</span> : null}
                                </Link>
                            </li>
                        ))}
                        <li>
                            <details className="app-area-details" open={pathname.startsWith("/areas")}>
                                <summary
                                    className={
                                        pathname.startsWith("/areas")
                                            ? "app-area-summary app-area-summary-active"
                                            : "app-area-summary"
                                    }
                                >
                                    <span aria-hidden="true" className="material-symbols-outlined">
                                        grid_view
                                    </span>
                                    <span>Khu vực</span>
                                    <span aria-hidden="true" className="material-symbols-outlined">
                                        expand_more
                                    </span>
                                </summary>
                                <ul className="app-area-list">
                                    {areaItems.map((area) => (
                                        <li key={area.key}>
                                            <Link className="app-area-link" href={area.href}>
                                                <span aria-hidden="true" className={`area-dot area-dot-${area.key}`} />
                                                <span>{area.label}</span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </details>
                        </li>
                    </ul>
                </nav>
                <Link className="app-settings-link" href="/settings">
                    <span aria-hidden="true" className="material-symbols-outlined">
                        settings
                    </span>
                    <span>Cài đặt</span>
                </Link>
                <div className="app-sidebar-footer">
                    <span aria-hidden="true" className="app-user-avatar">
                        <span className="material-symbols-outlined">person</span>
                    </span>
                    <div className="app-user">
                        <strong>{displayName}</strong>
                        <span>Chủ sở hữu</span>
                    </div>
                    <button
                        aria-label="Đăng xuất"
                        className="app-icon-button"
                        disabled={isSigningOut}
                        onClick={() => void signOut()}
                        type="button"
                    >
                        <span aria-hidden="true" className="material-symbols-outlined">
                            logout
                        </span>
                    </button>
                </div>
            </aside>
            <div className="app-main-column">
                <header className="app-header">
                    <form action="/search" className="app-search" role="search">
                        <label className="app-search-label" htmlFor="global-search">
                            <span aria-hidden="true" className="material-symbols-outlined">
                                search
                            </span>
                            <span className="sr-only">Tìm kiếm Omnis</span>
                            <input id="global-search" name="q" placeholder="Tìm khu vực hoặc việc…" type="search" />
                            <kbd>⌘K</kbd>
                        </label>
                    </form>
                    <button className="app-quick-add" onClick={() => setIsQuickAddOpen(true)} type="button">
                        <span aria-hidden="true" className="material-symbols-outlined">
                            add
                        </span>
                        <span>Thêm nhanh</span>
                    </button>
                </header>
                <nav className="app-mobile-nav" aria-label="Điều hướng nhanh">
                    {navigationItems.slice(0, 3).map((item) => (
                        <Link
                            aria-current={isActive(item.href) ? "page" : undefined}
                            className={
                                isActive(item.href) ? "app-mobile-link app-mobile-link-active" : "app-mobile-link"
                            }
                            href={item.href}
                            key={item.href}
                        >
                            <span aria-hidden="true" className="material-symbols-outlined">
                                {item.icon}
                            </span>
                            <span>{item.label}</span>
                        </Link>
                    ))}
                    <Link
                        className={
                            pathname.startsWith("/areas") ? "app-mobile-link app-mobile-link-active" : "app-mobile-link"
                        }
                        href="/areas"
                    >
                        <span aria-hidden="true" className="material-symbols-outlined">
                            grid_view
                        </span>
                        <span>Khu vực</span>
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
                                <p className="eyebrow">Ghi nhanh</p>
                                <h2 id="quick-add-heading">Thêm nhanh</h2>
                            </div>
                            <Button
                                aria-label="Đóng Thêm nhanh"
                                onClick={() => setIsQuickAddOpen(false)}
                                variant="ghost"
                            >
                                <span aria-hidden="true" className="material-symbols-outlined">
                                    close
                                </span>
                            </Button>
                        </div>
                        <form onSubmit={submitCapture}>
                            <fieldset className="quick-add-types">
                                <legend className="sr-only">Loại nội dung</legend>
                                {(["task", "note", "event", "reminder"] as CaptureType[]).map((type) => (
                                    <Button
                                        key={type}
                                        onClick={() => setCaptureType(type)}
                                        type="button"
                                        variant={captureType === type ? "primary" : "secondary"}
                                    >
                                        {type === "task"
                                            ? "Việc"
                                            : type === "note"
                                              ? "Ghi chú"
                                              : type === "event"
                                                ? "Sự kiện"
                                                : "Nhắc nhở"}
                                    </Button>
                                ))}
                            </fieldset>
                            {captureType === "note" ? (
                                <>
                                    <TextField
                                        id="quick-add-title"
                                        label="Tiêu đề (không bắt buộc)"
                                        onChange={(event) => setCaptureTitle(event.target.value)}
                                        placeholder="Tiêu đề ghi chú"
                                        value={captureTitle}
                                    />
                                    <label className="ui-label" htmlFor="quick-add-body">
                                        Nội dung
                                    </label>
                                    <textarea
                                        className="ui-input"
                                        id="quick-add-body"
                                        onChange={(event) => setCaptureBody(event.target.value)}
                                        placeholder="Viết ghi chú"
                                        value={captureBody}
                                    />
                                </>
                            ) : (
                                <TextField
                                    id="quick-add-title"
                                    label={captureType === "reminder" ? "Nội dung nhắc nhở" : "Tiêu đề"}
                                    onChange={(event) => setCaptureTitle(event.target.value)}
                                    placeholder="Bạn muốn ghi nhớ điều gì?"
                                    value={captureTitle}
                                />
                            )}
                            {captureType === "event" || captureType === "reminder" ? (
                                <TextField
                                    id="quick-add-time"
                                    label={captureType === "event" ? "Thời gian bắt đầu" : "Thời gian nhắc"}
                                    onChange={(event) => setCaptureTime(event.target.value)}
                                    type="datetime-local"
                                    value={captureTime}
                                />
                            ) : null}
                            {captureStatus ? (
                                <p aria-live="polite" className="ui-field-message">
                                    {captureStatus}
                                </p>
                            ) : null}
                            <div className="quick-add-actions">
                                <Button onClick={() => setIsQuickAddOpen(false)} type="button" variant="ghost">
                                    Hủy
                                </Button>
                                <Button disabled={isCaptureSubmitting} type="submit">
                                    {isCaptureSubmitting ? "Đang lưu…" : "Lưu"}
                                </Button>
                            </div>
                        </form>
                    </div>
                </dialog>
            ) : null}
        </div>
    );
}
