import { NextResponse } from "next/server";

import { claimDailyReviewOccurrences } from "../../../../../lib/reminders/daily-review";

export async function POST(request: Request) {
    const secret = process.env.CRON_SECRET;
    if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
        return NextResponse.json(
            { error: { code: "FORBIDDEN", message: "Job authorization is required." } },
            { status: 403 }
        );
    }
    try {
        return NextResponse.json({ data: await claimDailyReviewOccurrences() });
    } catch {
        return NextResponse.json(
            { error: { code: "INTERNAL_ERROR", message: "Daily review scheduling failed." } },
            { status: 500 }
        );
    }
}
