"use client";

import { ErrorState } from "../components/ui/states";

export default function Error({ reset }: { reset: () => void }) {
    return (
        <ErrorState description="The page could not be loaded. Try again." onAction={reset} title="Page unavailable" />
    );
}
