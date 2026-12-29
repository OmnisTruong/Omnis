"use client";

import { useEffect, useState } from "react";

import { EmptyState, ErrorState, LoadingState } from "../../components/ui/states";

type AreaRecord = { id: string; title?: string; name?: string; status?: string; start_at?: string; updated_at?: string };
type Area = {
    id: string;
    key: string;
    name: string;
    description?: string | null;
    is_hidden: boolean;
    openTasks: AreaRecord[];
    activeProjects: AreaRecord[];
    recentNotes: AreaRecord[];
    upcomingEvents: AreaRecord[];
};

function RecordLink({ href, record }: { href: string; record: AreaRecord }) {
    return <li><a href={`${href}?${href === "/tasks" ? "task" : href === "/projects" ? "project" : href === "/knowledge" ? "note" : "event"}=${record.id}`}>{record.title ?? record.name ?? "Untitled"}</a></li>;
}

function AreaSection({ title, records, href }: { title: string; records: AreaRecord[]; href: string }) {
    if (!records.length) return null;
    return <section className="area-record-section"><h3>{title}</h3><ul>{records.map((record) => <RecordLink href={href} key={record.id} record={record} />)}</ul></section>;
}

/** Renders owner-scoped Life Areas and only sections that have records. */
export default function AreasPage() {
    const [areas, setAreas] = useState<Area[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    useEffect(() => {
        fetch("/api/v1/areas")
            .then(async (response) => {
                const result = await response.json();
                if (!response.ok) throw new Error(result.error?.message ?? "Could not load Life Areas.");
                setAreas(result.data ?? []);
            })
            .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load Life Areas."))
            .finally(() => setLoading(false));
    }, []);

    return <div className="areas-page">
        <header className="page-header"><div><p className="eyebrow">Không gian chung</p><h1>7 khu vực cuộc sống</h1><p>Gom Việc, Dự án, Ghi chú và Sự kiện theo từng mảng sống.</p></div></header>
        {loading ? <LoadingState label="Loading Life Areas" /> : null}
        {error ? <ErrorState description={error} title="Life Areas unavailable" /> : null}
        {!loading && !error && !areas.length ? <EmptyState description="Create a Life Area to organize shared records." title="No Life Areas" /> : null}
        <div className="area-grid">
            {areas.filter((area) => !area.is_hidden).map((area) => <article className="area-card" id={area.key} key={area.id}>
                <span className="area-image" aria-hidden="true"><span className={`area-dot area-dot-${area.key}`} /></span>
                <span><h2>{area.name}</h2><p>{area.description}</p><AreaSection href="/tasks" records={area.openTasks} title="Open Tasks" /><AreaSection href="/projects" records={area.activeProjects} title="Active Projects" /><AreaSection href="/knowledge" records={area.recentNotes} title="Recent Notes" /><AreaSection href="/calendar" records={area.upcomingEvents} title="Upcoming Events" /></span>
            </article>)}
        </div>
    </div>;
}
