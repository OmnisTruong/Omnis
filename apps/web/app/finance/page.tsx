"use client";

import { useEffect, useState } from "react";

export default function FinancePage() {
    const [accounts, setAccounts] = useState<Array<{ id: string; name: string; kind: string; currency: string; opening_balance: string }>>([]);
    const [summary, setSummary] = useState<{ income: string; expense: string; net: string; currency: string } | null>(null);
    const [error, setError] = useState("");
    useEffect(() => {
        void Promise.all([fetch("/api/v1/finance/accounts"), fetch(`/api/v1/finance/summary?month=${new Date().toISOString().slice(0, 7)}&currency=VND`)]).then(async ([accountsResponse, summaryResponse]) => {
            if (!accountsResponse.ok || !summaryResponse.ok) { setError("Không thể tải dữ liệu tài chính."); return; }
            const accountResult = await accountsResponse.json(); const summaryResult = await summaryResponse.json();
            setAccounts(accountResult.data ?? []); setSummary(summaryResult.data ?? null);
        }).catch(() => setError("Không thể kết nối."));
    }, []);
    return <main className="route-page"><header className="route-header"><div><p className="eyebrow">Tài chính cá nhân</p><h1>Tài chính</h1><p>Ghi nhận thu chi, theo dõi số dư và giữ dữ liệu của bạn rõ ràng.</p></div><a className="button button-primary" href="/api/v1/finance/export?format=csv">Xuất CSV</a></header>{error ? <p role="alert">{error}</p> : null}<section className="dashboard-grid" aria-label="Tổng quan tài chính"><article className="surface-card"><h2>Thu nhập tháng</h2><strong>{summary?.income ?? "0.00"} {summary?.currency ?? "VND"}</strong></article><article className="surface-card"><h2>Chi tiêu tháng</h2><strong>{summary?.expense ?? "0.00"} {summary?.currency ?? "VND"}</strong></article><article className="surface-card"><h2>Ròng</h2><strong>{summary?.net ?? "0.00"} {summary?.currency ?? "VND"}</strong></article></section><section className="surface-card"><h2>Tài khoản</h2>{accounts.length === 0 ? <p>Chưa có tài khoản tài chính.</p> : <ul>{accounts.map((account) => <li key={account.id}><strong>{account.name}</strong> · {account.kind} · {account.opening_balance} {account.currency}</li>)}</ul>}</section></main>;
}
