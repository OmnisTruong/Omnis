import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Button } from "./button";
import { EmptyState, ErrorState, LoadingState } from "./states";
import { StatusMessage } from "./status-message";
import { TextField } from "./text-field";

describe("UI primitives", () => {
    it("renders a native button with a safe default type", () => {
        const markup = renderToStaticMarkup(<Button>Save</Button>);

        expect(markup).toContain('<button class="ui-button ui-button-primary" type="button">Save</button>');
    });

    it("associates a text field label and error message with the input", () => {
        const markup = renderToStaticMarkup(<TextField errorMessage="Required" id="title" label="Title" />);

        expect(markup).toContain('for="title"');
        expect(markup).toContain('aria-invalid="true"');
        expect(markup).toContain('aria-describedby="title-message"');
        expect(markup).toContain('role="alert"');
    });

    it("announces status meaning with a text prefix instead of color alone", () => {
        const markup = renderToStaticMarkup(<StatusMessage tone="success">Saved</StatusMessage>);

        expect(markup).toContain('role="status"');
        expect(markup).toContain("Success:");
        expect(markup).toContain("Saved");
    });

    it("provides accessible loading and empty state semantics", () => {
        const loading = renderToStaticMarkup(<LoadingState />);
        const empty = renderToStaticMarkup(<EmptyState description="Create your first task." title="No tasks yet" />);

        expect(loading).toContain('aria-busy="true"');
        expect(loading).toContain('role="status"');
        expect(empty).toContain('role="status"');
        expect(empty).toContain("No tasks yet");
    });

    it("provides an alert role for an error state", () => {
        const markup = renderToStaticMarkup(<ErrorState description="Try again later." title="Something went wrong" />);

        expect(markup).toContain('role="alert"');
        expect(markup).toContain('type="button"');
    });
});
