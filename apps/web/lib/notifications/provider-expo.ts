import type { NotificationPayload, NotificationProvider, NotificationProviderResult } from "./provider";

/** Sends Expo push messages through the HTTPS API without exposing private reminder context. */
export class ExpoNotificationProvider implements NotificationProvider {
    async send(payload: NotificationPayload): Promise<NotificationProviderResult> {
        if (!payload.pushToken) throw new Error("PUSH_TOKEN_MISSING");
        const response = await fetch("https://exp.host/--/api/v2/push/send", {
            body: JSON.stringify({
                body: payload.body,
                data: { deliveryId: payload.deliveryId },
                to: payload.pushToken,
                title: payload.title
            }),
            headers: { "Content-Type": "application/json" },
            method: "POST"
        });
        if (!response.ok) throw new Error(`EXPO_PROVIDER_${response.status}`);
        const result = (await response.json()) as { data?: { id?: string; status?: string; message?: string } };
        if (result.data?.status === "error") throw new Error(result.data.message ?? "EXPO_PROVIDER_REJECTED");
        return { providerMessageId: result.data?.id ?? payload.deliveryId };
    }
}
