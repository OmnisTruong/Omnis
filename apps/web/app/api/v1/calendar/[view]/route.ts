import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "../../../../../lib/supabase/server";
import { getCalendarData } from "../../../../../lib/events/repository";

const views = new Set(["agenda", "day", "month", "week"]);

function errorResponse(code: string, message: string, status: number) {
    return NextResponse.json({ error: { code, message } }, { status });
}

function dateAtUtc(date: string, hour: number) {
    return new Date(`${date}T${String(hour).padStart(2, "0")}:00:00.000Z`);
}

function rangeFor(view: string, date: string) {
    const anchor = dateAtUtc(date, 0);
    if (view === "day") return { from: anchor, to: new Date(anchor.getTime() + 24 * 60 * 60 * 1000) };
    if (view === "week" || view === "agenda") {
        const day = anchor.getUTCDay();
        const mondayOffset = day === 0 ? -6 : 1 - day;
        const from = new Date(anchor.getTime() + mondayOffset * 24 * 60 * 60 * 1000);
        return { from, to: new Date(from.getTime() + 7 * 24 * 60 * 60 * 1000) };
    }
    const to = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, 1));
    return { from: new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 1)), to };
}

export async function GET(request: Request, context: { params: Promise<{ view: string }> }) {
    const { view } = await context.params;
    const date = new URL(request.url).searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
    if (!views.has(view) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
        return errorResponse("VALIDATION_ERROR", "Invalid calendar view or date.", 422);
    }
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return errorResponse("UNAUTHENTICATED", "Authentication is required.", 401);
    const range = rangeFor(view, date);
    try {
        const calendar = await getCalendarData(
            data.user.id,
            range.from.toISOString(),
            range.to.toISOString(),
            new Date().toISOString()
        );
        return NextResponse.json({
            data: {
                view,
                range: { from: range.from.toISOString(), to: range.to.toISOString() },
                ...calendar
            }
        });
    } catch {
        return errorResponse("INTERNAL_ERROR", "Could not load calendar.", 500);
    }
}
