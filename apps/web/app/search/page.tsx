"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { EmptyState, ErrorState, LoadingState } from "../../components/ui/states";

type SearchResult = {
    area?: string | null;
    href: string;
    id: string;
    snippet?: string;
    status?: string | null;
    title: string;
    type: "task" | "project" | "event" | "note";
};

async function fetchResults(query: string): Promise<SearchResult[]> {
    const params = new URLSearchParams({ page: "1", pageSize: "50", q: query });
    const response = await fetch(`/api/v1/search?${params.toString()}`);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error?.message ?? "Could not load search results.");
    return result.data ?? [];
}

const typeLabels: Record<SearchResult["type"], string> = {
    event: "Event",
    note: "Note",
    project: "Project",
    task: "Task"
};

const resultHrefs = new Set(["/tasks", "/projects", "/calendar", "/knowledge"]);

function isSafeHref(href: string): boolean {
    try {
        return resultHrefs.has(new URL(href, window.location.origin).pathname);
    } catch {
        return false;
    }
}

function SearchResultItem({ result }: { result: SearchResult }) {
    return (
        <li className="search-result" key={`${result.type}-${result.id}`}>
            <span className="search-result-type">{typeLabels[result.type]}</span>
            <div>
                {isSafeHref(result.href) ? <a href={result.href}>{result.title}</a> : <h2>{result.title}</h2>}
                {result.status ? <p>{result.status}</p> : null}
                {result.snippet ? <p>{result.snippet}</p> : null}
            </div>
            {result.area ? <span className="search-result-area">Area linked</span> : null}
        </li>
    );
}

function SearchContent() {
    const searchParams = useSearchParams();
    const initialQuery = searchParams.get("q") ?? "";
    const [query, setQuery] = useState(initialQuery);
    const [results, setResults] = useState<SearchResult[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        setQuery(initialQuery);
    }, [initialQuery]);

    useEffect(() => {
        if (!query.trim()) {
            setResults([]);
            setError("");
            setLoading(false);
            return;
        }
        let cancelled = false;
        setLoading(true);
        setError("");
        fetchResults(query)
            .then((nextResults) => {
                if (!cancelled) setResults(nextResults);
            })
            .catch((reason: unknown) => {
                if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load search results.");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [query]);

    const types = useMemo(() => Array.from(new Set(results.map((result) => result.type))), [results]);

    return (
        <div className="search-page">
            <header className="page-header">
                <div>
                    <p className="eyebrow">Find</p>
                    <h1>Tìm kiếm</h1>
                    <p>Tìm trong Việc, Dự án, Ghi chú và Inbox của bạn.</p>
                </div>
            </header>
            <form className="search-page-form" onSubmit={(event) => event.preventDefault()}>
                <label className="ui-field" htmlFor="search-query">
                    Từ khóa
                    <input
                        className="ui-input"
                        id="search-query"
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Tìm kiếm..."
                        value={query}
                    />
                </label>
            </form>
            {types.length > 0 ? (
                <div aria-label="Result types" className="search-chips">
                    {types.map((type) => (
                        <span key={type}>
                            {typeLabels[type]} · {results.filter((result) => result.type === type).length}
                        </span>
                    ))}
                </div>
            ) : null}
            {loading ? <LoadingState label="Loading search results" /> : null}
            {error ? <ErrorState description={error} title="Search unavailable" /> : null}
            {!loading && !error && !query.trim() ? (
                <EmptyState description="Enter a word or phrase to search your records." title="Start searching" />
            ) : null}
            {!loading && !error && query.trim() && results.length === 0 ? (
                <EmptyState description="Try a different word or phrase." title="No results" />
            ) : null}
            {!loading && !error && results.length > 0 ? (
                <ul className="search-results" role="list">
                    {results.map((result) => <SearchResultItem key={`${result.type}-${result.id}`} result={result} />)}
                </ul>
            ) : null}
        </div>
    );
}

export default function SearchPage() {
    return (
        <Suspense fallback={<LoadingState label="Loading search" />}>
            <SearchContent />
        </Suspense>
    );
}
