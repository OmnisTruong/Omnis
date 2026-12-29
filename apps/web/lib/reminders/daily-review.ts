import { createSupabaseAdminClient } from "../supabase/admin";
import { dailyReviewOccurrence } from "./domain";

/** Claims due daily-review occurrences using each profile's local timezone and preference. */
export async function claimDailyReviewOccurrences(now = new Date()) {
    const supabase = createSupabaseAdminClient();
    const { data: profiles, error } = await supabase
        .from("profiles")
        .select("id, timezone, default_reminder_time")
        .eq("daily_review_enabled", true)
        .limit(500);
    if (error) throw new Error("DAILY_REVIEW_PROFILE_READ_FAILED");
    const claimed: string[] = [];
    for (const profile of profiles ?? []) {
        const occurrence = dailyReviewOccurrence(now, profile.timezone, profile.default_reminder_time);
        if (Date.parse(occurrence.scheduledFor) > now.getTime()) continue;
        const { error: insertError } = await supabase.from("daily_review_deliveries").insert({
            owner_id: profile.id,
            local_date: occurrence.localDate,
            scheduled_for: occurrence.scheduledFor,
            channel: "in_app",
            state: "pending"
        });
        if (!insertError || insertError.code === "23505") claimed.push(`${profile.id}:${occurrence.localDate}`);
    }
    return { claimed: claimed.length };
}
