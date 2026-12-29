import { NextResponse } from "next/server";

import { ExpoNotificationProvider } from "../../../../../lib/notifications/provider-expo";
import { dispatchDueReminders } from "../../../../../lib/reminders/dispatcher";

export async function POST(request: Request) {
    const secret = process.env.CRON_SECRET;
    const authorization = request.headers.get("authorization");
    if (!secret || authorization !== `Bearer ${secret}`) {
        return NextResponse.json(
            { error: { code: "FORBIDDEN", message: "Job authorization is required." } },
            { status: 403 }
        );
    }
    try {
        return NextResponse.json({ data: await dispatchDueReminders(new ExpoNotificationProvider()) });
    } catch {
        return NextResponse.json(
            { error: { code: "INTERNAL_ERROR", message: "Reminder dispatch failed." } },
            { status: 500 }
        );
    }
}
