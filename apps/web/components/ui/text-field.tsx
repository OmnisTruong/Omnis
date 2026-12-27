import type { InputHTMLAttributes } from "react";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    errorMessage?: string;
    hint?: string;
}

/**
 * Renders a labeled input with optional hint and accessible error description.
 *
 * @param {TextFieldProps} props - Input props and visible field messaging.
 * @returns {JSX.Element} A labeled text field.
 */
export function TextField({ errorMessage, hint, id, label, ...props }: TextFieldProps) {
    const messageId = `${id}-message`;
    const describedBy = errorMessage || hint ? messageId : undefined;

    return (
        <div className="ui-field">
            <label className="ui-label" htmlFor={id}>
                {label}
            </label>
            <input
                aria-describedby={describedBy}
                aria-invalid={Boolean(errorMessage)}
                className={`ui-input${errorMessage ? " ui-input-error" : ""}`}
                id={id}
                {...props}
            />
            {errorMessage || hint ? (
                <p
                    className={errorMessage ? "ui-field-message ui-field-error" : "ui-field-message"}
                    id={messageId}
                    role={errorMessage ? "alert" : undefined}
                >
                    {errorMessage ?? hint}
                </p>
            ) : null}
        </div>
    );
}
