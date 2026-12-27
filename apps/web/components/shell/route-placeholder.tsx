import { EmptyState } from "../ui/states";

interface RoutePlaceholderProps {
    description: string;
    title: string;
}

/**
 * Renders a consistent placeholder until a route receives its domain data slice.
 *
 * @param {RoutePlaceholderProps} props - Route title and scope description.
 * @returns {JSX.Element} A route heading and meaningful empty state.
 */
export function RoutePlaceholder({ description, title }: RoutePlaceholderProps) {
    return (
        <>
            <p className="eyebrow">Omnis</p>
            <h1>{title}</h1>
            <EmptyState description={description} title="Nothing here yet" />
        </>
    );
}
