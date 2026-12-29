import { NextResponse } from "next/server";
import { z } from "zod";

import { createSupabaseServerClient } from "../../../../../lib/supabase/server";
import { registerPushToken } from "../../../../../lib/reminders/repository";

const tokenSchema = z.object({ expoPushToken: z.string().trim().min(1).max(255) }).strict();

export async function POST(request: Request) {
    const parsed = tokenSchema.safeParse(await request.json());
    if (!parsed.success)
        return NextResponse.json(
            { error: { code: "VALIDATION_ERROR", message: "Invalid push token." } },
            { status: 422 }
        );
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user)
        return NextResponse.json(
            { error: { code: "UNAUTHENTICATED", message: "Authentication is required." } },
            { status: 401 }
        );
    try {
        return NextResponse.json(
            { data: await registerPushToken(data.user.id, parsed.data.expoPushToken) },
            { status: 201 }
        );
    } catch {
        return NextResponse.json(
            { error: { code: "INTERNAL_ERROR", message: "Could not register push token." } },
            { status: 500 }
        );
    }
}
