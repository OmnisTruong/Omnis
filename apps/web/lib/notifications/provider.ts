export type NotificationPayload = {
    body: string;
    deliveryId: string;
    ownerId: string;
    pushToken?: string;
    title: string;
};

export type NotificationProviderResult = { providerMessageId: string };

/** Sends a notification through a server-side provider. */
export interface NotificationProvider {
    send(payload: NotificationPayload): Promise<NotificationProviderResult>;
}

/** Classifies provider/network failures without exposing provider details publicly. */
export function isRetryableProviderError(error: unknown): boolean {
    if (!(error instanceof Error)) return true;
    return !/invalid|denied|unregistered|unauthorized|forbidden/i.test(error.message);
}
