"use client";

import { useEffect, useState } from "react";

import { Button } from "../ui/button";

type InboxValue = { id: string; priority: string; title: string };

type InboxProcessDialogProps = {
    item: InboxValue | null;
    onClose: () => void;
    onDeleted: () => void;
    onPromoted: () => void;
};

export function InboxProcessDialog({ item, onClose, onDeleted, onPromoted }: InboxProcessDialogProps) {
    const [lifeAreaId, setLifeAreaId] = useState("");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!item) return;
        setLifeAreaId("");
        setError("");
    }, [item]);

    useEffect(() => {
        if (!item) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [item, onClose]);

    if (!item) return null;
    const currentItem = item;

    async function promote() {
        if (!lifeAreaId.trim()) {
            setError("Select a Life Area before promoting this item.");
            return;
        }
        await mutate({ lifeAreaId, status: "todo" });
    }

    async function remove() {
        setSaving(true);
        setError("");
        try {
            const response = await fetch(`/api/v1/inbox/${currentItem.id}`, { method: "DELETE" });
            if (!response.ok) throw new Error("Could not delete Inbox item.");
            onDeleted();
            onClose();
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not delete Inbox item.");
        } finally {
            setSaving(false);
        }
    }

    async function mutate(body: { lifeAreaId: string; status: "todo" }) {
        setSaving(true);
        setError("");
        try {
            const response = await fetch(`/api/v1/inbox/${currentItem.id}`, {
                body: JSON.stringify(body),
                headers: { "Content-Type": "application/json" },
                method: "PATCH"
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error?.message ?? "Could not process Inbox item.");
            onPromoted();
            onClose();
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not process Inbox item.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div aria-modal="true" className="dialog-backdrop" role="dialog" aria-labelledby="inbox-process-heading">
            <div className="dialog-panel">
                <div className="dialog-heading">
                    <div>
                        <p className="eyebrow">Inbox processing</p>
                        <h2 id="inbox-process-heading">Xử lý Inbox item</h2>
                    </div>
                    <Button onClick={onClose} variant="ghost">
                        Close
                    </Button>
                </div>
                <p>{item.title}</p>
                <label className="ui-field" htmlFor="inbox-life-area">
                    Life Area ID
                    <input
                        className="ui-input"
                        id="inbox-life-area"
                        onChange={(event) => setLifeAreaId(event.target.value)}
                        value={lifeAreaId}
                    />
                </label>
                {error ? (
                    <p aria-live="assertive" className="ui-field-error">
                        {error}
                    </p>
                ) : null}
                <div className="dialog-actions">
                    <Button disabled={saving} onClick={() => void remove()} variant="danger">
                        Delete
                    </Button>
                    <Button disabled={saving} onClick={onClose} variant="secondary">
                        Cancel
                    </Button>
                    <Button disabled={saving} onClick={() => void promote()}>
                        {saving ? "Saving..." : "Promote"}
                    </Button>
                </div>
            </div>
        </div>
    );
}
