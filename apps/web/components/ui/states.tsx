import { Button } from "./button";
import { StatusMessage } from "./status-message";

interface ActionStateProps {
    actionLabel?: string;
    description: string;
    onAction?: () => void;
    title: string;
}

/**
 * Renders a non-interactive loading state for content that is not ready.
 *
 * @param {{ label?: string }} props - Optional announcement label.
 * @returns {JSX.Element} An accessible loading indicator.
 */
export function LoadingState({ label = "Loading content" }: { label?: string }) {
    return <div aria-busy="true" aria-label={label} className="ui-state ui-state-loading" role="status" />;
}

/**
 * Renders an empty state with an optional next action.
 *
 * @param {ActionStateProps} props - Empty-state copy and optional action.
 * @returns {JSX.Element} An empty state.
 */
export function EmptyState({ actionLabel, description, onAction, title }: ActionStateProps) {
    return (
        <section className="ui-state" role="status">
            <h2>{title}</h2>
            <p>{description}</p>
            {actionLabel && onAction ? <Button onClick={onAction}>{actionLabel}</Button> : null}
        </section>
    );
}

/**
 * Renders an error state with an optional retry action.
 *
 * @param {ActionStateProps} props - Error copy and optional retry action.
 * @returns {JSX.Element} An error state.
 */
export function ErrorState({
    actionLabel = "Try again",
    description,
    onAction,
    title = "Something went wrong"
}: ActionStateProps) {
    return (
        <section className="ui-state" role="alert">
            <h2>{title}</h2>
            <p>{description}</p>
            {onAction ? <Button onClick={onAction}>{actionLabel}</Button> : null}
        </section>
    );
}

/**
 * Renders a success confirmation with an assertive text label.
 *
 * @param {{ children: React.ReactNode }} props - Confirmation content.
 * @returns {JSX.Element} A success message.
 */
export function SuccessState({ children }: { children: React.ReactNode }) {
    return <StatusMessage tone="success">{children}</StatusMessage>;
}
