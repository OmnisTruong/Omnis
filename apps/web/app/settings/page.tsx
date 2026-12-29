"use client";

import { FormEvent, useEffect, useState } from "react";

import { Button } from "../../components/ui/button";
import { ErrorState, LoadingState } from "../../components/ui/states";

type Profile = {
    daily_review_enabled: boolean;
    display_name: string | null;
    timezone: string;
};

export default function SettingsPage() {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [displayName, setDisplayName] = useState("");
    const [timezone, setTimezone] = useState("UTC");
    const [dailyReviewEnabled, setDailyReviewEnabled] = useState(true);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [exporting, setExporting] = useState(false);
    const [deleting, setDeleting] = useState(false);

    async function loadProfile() {
        setLoading(true);
        setError("");
        try {
            const response = await fetch("/api/me");
            const result = await response.json();
            if (!response.ok) throw new Error(result.error?.message ?? "Could not load settings.");
            const next = result.data as Profile;
            setProfile(next);
            setDisplayName(next.display_name ?? "");
            setTimezone(next.timezone);
            setDailyReviewEnabled(next.daily_review_enabled);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not load settings.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void loadProfile();
    }, []);

    async function exportData() {
        setExporting(true);
        setError("");
        try {
            const response = await fetch("/api/export");
            if (!response.ok) {
                const result = await response.json();
                throw new Error(result.error?.message ?? "Could not export data.");
            }
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "omnis-export.json";
            link.click();
            URL.revokeObjectURL(url);
            setMessage("Export downloaded.");
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not export data.");
        } finally {
            setExporting(false);
        }
    }

    async function deleteAccount() {
        if (!window.confirm("Tài khoản và dữ liệu cá nhân sẽ bị xóa. Bạn có chắc chắn không?")) return;
        const confirmation = window.prompt("Nhập DELETE MY ACCOUNT để xác nhận.");
        if (confirmation !== "DELETE MY ACCOUNT") return;

        setDeleting(true);
        setError("");
        try {
            const response = await fetch("/api/account/delete", {
                body: JSON.stringify({ confirmation }),
                headers: { "Content-Type": "application/json" },
                method: "DELETE"
            });
            const result = response.status === 204 ? null : await response.json();
            if (!response.ok) throw new Error(result?.error?.message ?? "Could not delete account.");
            window.location.assign("/sign-in");
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not delete account.");
        } finally {
            setDeleting(false);
        }
    }

    async function saveProfile(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSaving(true);
        setError("");
        setMessage("");
        try {
            const response = await fetch("/api/me", {
                body: JSON.stringify({ dailyReviewEnabled, displayName, timezone }),
                headers: { "Content-Type": "application/json" },
                method: "PATCH"
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error?.message ?? "Could not save settings.");
            setProfile(result.data as Profile);
            setMessage("Settings saved.");
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not save settings.");
        } finally {
            setSaving(false);
        }
    }

    if (loading) return <LoadingState label="Loading settings" />;
    if (error && !profile)
        return <ErrorState description={error} onAction={() => void loadProfile()} title="Settings unavailable" />;

    return (
        <div className="settings-page">
            <header className="page-header">
                <div>
                    <p className="eyebrow">Personalize</p>
                    <h1>Cài đặt</h1>
                    <p>Kiểm soát hồ sơ và nhịp đánh giá ngày của bạn.</p>
                </div>
            </header>
            <form className="settings-form" onSubmit={(event) => void saveProfile(event)}>
                <section className="settings-section" aria-labelledby="account-heading">
                    <h2 id="account-heading">Tài khoản</h2>
                    <label className="ui-field" htmlFor="display-name">
                        Tên hiển thị
                        <input
                            className="ui-input"
                            id="display-name"
                            onChange={(event) => setDisplayName(event.target.value)}
                            value={displayName}
                        />
                    </label>
                </section>
                <section className="settings-section" aria-labelledby="timezone-heading">
                    <h2 id="timezone-heading">Múi giờ</h2>
                    <label className="ui-field" htmlFor="timezone">
                        IANA timezone
                        <input
                            className="ui-input"
                            id="timezone"
                            onChange={(event) => setTimezone(event.target.value)}
                            value={timezone}
                        />
                    </label>
                </section>
                <section className="settings-section" aria-labelledby="review-heading">
                    <h2 id="review-heading">Đánh giá</h2>
                    <label className="settings-toggle" htmlFor="daily-review">
                        <input
                            checked={dailyReviewEnabled}
                            id="daily-review"
                            onChange={(event) => setDailyReviewEnabled(event.target.checked)}
                            type="checkbox"
                        />{" "}
                        Bật daily review
                    </label>
                </section>
                <div className="settings-actions">
                    <Button disabled={saving}>{saving ? "Đang lưu..." : "Lưu thay đổi"}</Button>
                </div>
            </form>
            {message ? (
                <p aria-live="polite" className="ui-field-message">
                    {message}
                </p>
            ) : null}
            {error ? (
                <p aria-live="assertive" className="ui-field-error">
                    {error}
                </p>
            ) : null}
            <section className="settings-section settings-export" aria-labelledby="export-heading">
                <h2 id="export-heading">Export dữ liệu</h2>
                <p>Tải xuống bản sao JSON của các dữ liệu cá nhân thuộc tài khoản hiện tại.</p>
                <Button disabled={exporting} onClick={() => void exportData()} type="button" variant="secondary">
                    {exporting ? "Đang export..." : "Tải export JSON"}
                </Button>
            </section>
            <section className="settings-section" aria-labelledby="danger-heading">
                <h2 id="danger-heading">Vùng nguy hiểm</h2>
                <p>Xóa tài khoản là thao tác không thể hoàn tác.</p>
                <Button disabled={deleting} onClick={() => void deleteAccount()} type="button" variant="danger">
                    {deleting ? "Đang xóa..." : "Xóa tài khoản"}
                </Button>
            </section>
        </div>
    );
}
