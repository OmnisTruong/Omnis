import { NextResponse } from "next/server";

import { profileUpdateSchema } from "../../../lib/profile-schema";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

/**
 * Returns the authenticated user's profile without auth tokens or sensitive fields.
 *
 * @returns {Promise<NextResponse>} Profile data or an authentication error.
 */
export async function GET() {
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
        return NextResponse.json(
            { error: { code: "UNAUTHENTICATED", message: "Authentication is required." } },
            { status: 401 }
        );
    }

    const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, locale, timezone, week_start_day, default_reminder_time, daily_review_enabled")
        .eq("id", authData.user.id)
        .single();

    if (error) {
        return NextResponse.json(
            { error: { code: "PROFILE_READ_FAILED", message: "Could not load profile." } },
            { status: 500 }
        );
    }

    return NextResponse.json({ data });
}

/**
 * Updates only allowlisted profile preferences for the authenticated user.
 *
 * @param {Request} request - Incoming profile update request.
 * @returns {Promise<NextResponse>} Updated safe profile data or a structured error.
 */
export async function PATCH(request: Request) {
    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
        return NextResponse.json(
            { error: { code: "UNAUTHENTICATED", message: "Authentication is required." } },
            { status: 401 }
        );
    }

    const result = profileUpdateSchema.safeParse(await request.json());

    if (!result.success) {
        return NextResponse.json(
            { error: { code: "VALIDATION_ERROR", message: "Invalid profile data.", details: result.error.flatten() } },
            { status: 422 }
        );
    }

    const update = {
        ...(result.data.displayName === undefined ? {} : { display_name: result.data.displayName }),
        ...(result.data.locale === undefined ? {} : { locale: result.data.locale }),
        ...(result.data.timezone === undefined ? {} : { timezone: result.data.timezone }),
        ...(result.data.weekStartDay === undefined ? {} : { week_start_day: result.data.weekStartDay }),
        ...(result.data.defaultReminderTime === undefined
            ? {}
            : { default_reminder_time: result.data.defaultReminderTime }),
        ...(result.data.dailyReviewEnabled === undefined
            ? {}
            : { daily_review_enabled: result.data.dailyReviewEnabled })
    };

    const { data, error } = await supabase
        .from("profiles")
        .update(update)
        .eq("id", authData.user.id)
        .select("id, display_name, locale, timezone, week_start_day, default_reminder_time, daily_review_enabled")
        .single();

    if (error) {
        return NextResponse.json(
            { error: { code: "PROFILE_UPDATE_FAILED", message: "Could not update profile." } },
            { status: 500 }
        );
    }

    return NextResponse.json({ data });
}
