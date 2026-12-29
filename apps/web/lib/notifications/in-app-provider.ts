import type { NotificationProvider, NotificationPayload, NotificationProviderResult } from "./provider";

/** Persists an in-app notification as the durable fallback channel. */
export class InAppNotificationProvider implements NotificationProvider {
    constructor(private readonly insert: (payload: NotificationPayload) => Promise<void>) {}

    async send(payload: NotificationPayload): Promise<NotificationProviderResult> {
        await this.insert(payload);
        return { providerMessageId: payload.deliveryId };
    }
}
