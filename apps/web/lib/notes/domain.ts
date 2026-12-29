import type { NoteCreateInput, NoteUpdateInput } from "@omnis/api-contracts/note";

/** Derives a concise Note title from an explicit title or the first Markdown line. */
export function deriveNoteTitle(title: string | null | undefined, bodyMarkdown: string): string | null {
    const explicit = title?.trim();
    if (explicit) return explicit.slice(0, 240);
    const firstLine = bodyMarkdown
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find(Boolean);
    if (!firstLine) return null;
    return (
        firstLine
            .replace(/^#{1,6}\s+/, "")
            .trim()
            .slice(0, 240) || null
    );
}

/** Normalizes Note input while preserving the Markdown body as the authoritative content. */
export function normalizeNoteCreate(input: NoteCreateInput) {
    return {
        body_markdown: input.bodyMarkdown,
        life_area_id: input.lifeAreaId ?? null,
        title: deriveNoteTitle(input.title, input.bodyMarkdown)
    };
}

/** Converts a partial Note update into allowlisted database fields. */
export function normalizeNoteUpdate(input: NoteUpdateInput) {
    const update: Record<string, unknown> = {};
    if (input.bodyMarkdown !== undefined) update.body_markdown = input.bodyMarkdown;
    if (input.lifeAreaId !== undefined) update.life_area_id = input.lifeAreaId;
    if (input.title !== undefined) {
        update.title = input.title;
        if (input.title === null && input.bodyMarkdown !== undefined) {
            update.title = deriveNoteTitle(null, input.bodyMarkdown);
        }
    } else if (input.bodyMarkdown !== undefined) {
        update.title = deriveNoteTitle(null, input.bodyMarkdown);
    }
    return update;
}
