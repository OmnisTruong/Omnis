import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    children: ReactNode;
    variant?: ButtonVariant;
}

/**
 * Renders a keyboard-accessible button with a semantic visual variant.
 *
 * @param {ButtonProps} props - Native button props and the visual variant.
 * @returns {JSX.Element} A styled native button.
 */
export function Button({ children, className = "", variant = "primary", ...props }: ButtonProps) {
    return (
        <button
            className={`ui-button ui-button-${variant} ${className}`.trim()}
            type={props.type ?? "button"}
            {...props}
        >
            {children}
        </button>
    );
}
