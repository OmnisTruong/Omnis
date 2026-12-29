import type { NoteCreateInput, NoteLinksInput, NoteListQuery, NoteUpdateInput } from "@omnis/api-contracts/note";

import { createSupabaseServerClient } from "../supabase/server";
import { normalizeNoteCreate, normalizeNoteUpdate } from "./domain";

/** Lists active Notes owned by the authenticated user. */
export async function listNotes(query: NoteListQuery) {
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) throw new Error("UNAUTHENTICATED");
    const from = (query.page - 1) * query.pageSize;
    const to = from + query.pageSize - 1;
    let request = supabase
        .from("notes")
        .select("*", { count: "exact" })
        .eq("owner_id", authData.user.id)
        .is("deleted_at", null)
        .range(from, to)
        .order("updated_at", { ascending: false });
    if (query.lifeAreaId) request = request.eq("life_area_id", query.lifeAreaId);
    if (query.search) request = request.or(`title.ilike.%${query.search}%,body_markdown.ilike.%${query.search}%`);
    const { data, error, count } = await request;
    if (error) throw new Error("NOTE_LIST_FAILED");
    return { data: data ?? [], totalItems: count ?? 0 };
}

/** Creates an owner-scoped Note with normalized title and preserved Markdown. */
export async function insertNote(ownerId: string, input: NoteCreateInput) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
        .from("notes")
        .insert({ owner_id: ownerId, ...normalizeNoteCreate(input) })
        .select("*")
        .single();
    if (error) throw new Error(error.code === "23503" ? "OWNERSHIP_REFERENCE_INVALID" : "NOTE_CREATE_FAILED");
    return data;
}

/** Returns one active Note with owner-scoped link metadata. */
export async function getNote(ownerId: string, noteId: string) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
        .from("notes")
        .select("*, note_task_links(task_id), note_project_links(project_id)")
        .eq("id", noteId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .single();
    if (error) throw new Error(error.code === "PGRST116" ? "NOTE_NOT_FOUND" : "NOTE_READ_FAILED");
    return data;
}

/** Updates only allowlisted fields on an active owner-scoped Note. */
export async function updateNote(ownerId: string, noteId: string, input: NoteUpdateInput) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
        .from("notes")
        .update(normalizeNoteUpdate(input))
        .eq("id", noteId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .select("*")
        .single();
    if (error) throw new Error(error.code === "PGRST116" ? "NOTE_NOT_FOUND" : "NOTE_UPDATE_FAILED");
    return data;
}

/** Soft-deletes a Note without deleting Tasks or Projects. */
export async function deleteNote(ownerId: string, noteId: string) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
        .from("notes")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", noteId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .select("id")
        .single();
    if (error || !data) throw new Error(error?.code === "PGRST116" ? "NOTE_NOT_FOUND" : "NOTE_DELETE_FAILED");
}

/** Replaces Note links after validating active same-owner targets. */
export async function replaceNoteLinks(ownerId: string, noteId: string, input: NoteLinksInput) {
    const supabase = await createSupabaseServerClient();
    const { data: note, error: noteError } = await supabase
        .from("notes")
        .select("id")
        .eq("id", noteId)
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .single();
    if (noteError || !note) throw new Error("NOTE_NOT_FOUND");
    const { error } = await supabase.rpc("replace_note_links", {
        p_owner_id: ownerId,
        p_note_id: noteId,
        p_task_ids: input.taskIds.length ? input.taskIds : null,
        p_project_ids: input.projectIds.length ? input.projectIds : null
    });
    if (error) {
        if (error.message.includes("NOTE_NOT_FOUND")) throw new Error("NOTE_NOT_FOUND");
        if (error.message.includes("OWNERSHIP_REFERENCE_INVALID")) throw new Error("OWNERSHIP_REFERENCE_INVALID");
        throw new Error("NOTE_LINK_UPDATE_FAILED");
    }
    return getNote(ownerId, noteId);
}
