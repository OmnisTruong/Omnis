import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "../../../../lib/supabase/server";

const sharedSelect = "id,title,life_area_id";

/** Returns owner-scoped Life Areas with linked records grouped for shared context views. */
export async function GET() {
    try {
        const supabase = await createSupabaseServerClient();
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError || !authData.user) {
            return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Authentication is required." } }, { status: 401 });
        }
        const user = authData.user;
        const [areas, tasks, projects, notes, events] = await Promise.all([
            supabase.from("life_areas").select("id,key,name,description,position,is_hidden,is_active").eq("owner_id", user.id).eq("is_active", true).order("position"),
            supabase.from("tasks").select(`${sharedSelect},status,priority`).eq("owner_id", user.id).eq("status", "todo").is("deleted_at", null).limit(100),
            supabase.from("projects").select("id,name,life_area_id,status").eq("owner_id", user.id).eq("status", "active").is("deleted_at", null).limit(100),
            supabase.from("notes").select("id,title,life_area_id,updated_at").eq("owner_id", user.id).is("deleted_at", null).order("updated_at", { ascending: false }).limit(100),
            supabase.from("events").select("id,title,life_area_id,start_at,end_at").eq("owner_id", user.id).is("deleted_at", null).gte("start_at", new Date().toISOString()).order("start_at").limit(100)
        ]);
        const firstError = [areas, tasks, projects, notes, events].find((result) => result.error)?.error;
        if (firstError) throw new Error("AREA_READ_FAILED");
        const rows = areas.data ?? [];
        return NextResponse.json({
            data: rows.map((area) => ({
                ...area,
                openTasks: (tasks.data ?? []).filter((item) => item.life_area_id === area.id),
                activeProjects: (projects.data ?? []).filter((item) => item.life_area_id === area.id),
                recentNotes: (notes.data ?? []).filter((item) => item.life_area_id === area.id).slice(0, 5),
                upcomingEvents: (events.data ?? []).filter((item) => item.life_area_id === area.id).slice(0, 5)
            }))
        });
    } catch {
        return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "Could not load Life Areas." } }, { status: 500 });
    }
}
