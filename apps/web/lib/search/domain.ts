import type { SearchResultType } from "@omnis/api-contracts/search";

export type SearchRecord = {
    id: string;
    title: string;
    snippet: string;
    type: SearchResultType;
    href?: string;
    area?: string | null;
    status?: string | null;
    date?: string | null;
};

/** Ranks title matches ahead of prefix and body-only matches without exposing private content. */
export function rankSearchResults(query: string, records: SearchRecord[]): SearchRecord[] {
    const normalized = query.trim().toLowerCase();
    return [...records].sort((left, right) => score(right, normalized) - score(left, normalized));
}

function score(record: SearchRecord, query: string): number {
    const title = record.title.toLowerCase();
    const snippet = record.snippet.toLowerCase();
    if (title === query) return 3;
    if (title.startsWith(query)) return 2;
    if (title.includes(query)) return 1.5;
    if (snippet.includes(query)) return 1;
    return 0;
}
