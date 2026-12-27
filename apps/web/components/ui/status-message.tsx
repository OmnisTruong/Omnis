import type { ReactNode } from "react";

type StatusTone = "info" | "success" | "warning" | "error";

interface StatusMessageProps {
    children: ReactNode;
    tone?: StatusTone;
}

/**
 * Renders a status message whose meaning is conveyed by text as well as color.
 *
 * @param {StatusMessageProps} props - Message content and semantic tone.
 * @returns {JSX.Element} An announced status message.
 */
export function StatusMessage({ children, tone = "info" }: StatusMessageProps) {
    return (
        <div className={`ui-status ui-status-${tone}`} role={tone === "error" ? "alert" : "status"}>
            <strong>{tone[0].toUpperCase() + tone.slice(1)}:</strong> {children}
        </div>
    );
}
