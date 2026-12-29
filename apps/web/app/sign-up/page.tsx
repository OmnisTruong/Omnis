"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { Button } from "../../components/ui/button";
import { TextField } from "../../components/ui/text-field";

export default function SignUpPage() {
    const [displayName, setDisplayName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [status, setStatus] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSubmitting(true);
        setStatus("");

        try {
            const response = await fetch("/api/auth/sign-up", {
                body: JSON.stringify({ displayName, email, password }),
                headers: { "Content-Type": "application/json" },
                method: "POST"
            });
            const result = await response.json();

            if (!response.ok) {
                setStatus(result.error?.message ?? "Could not create your account.");
                return;
            }

            setStatus("Your account is ready. Check your email if confirmation is required.");
        } catch {
            setStatus("Could not connect. Try again.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main className="auth-page">
            <section className="auth-card" aria-labelledby="sign-up-title">
                <div className="auth-mark" aria-hidden="true">
                    O
                </div>
                <p className="auth-kicker">Start with clarity</p>
                <h1 id="sign-up-title">Your life, in one place.</h1>
                <p className="auth-intro">Capture the loose ends. Keep the important things moving.</p>
                <form className="auth-form" onSubmit={handleSubmit}>
                    <TextField
                        autoComplete="name"
                        id="sign-up-name"
                        label="What should we call you?"
                        onChange={(event) => setDisplayName(event.target.value)}
                        placeholder="Your name"
                        required
                        value={displayName}
                    />
                    <TextField
                        autoComplete="email"
                        id="sign-up-email"
                        label="Email address"
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="you@example.com"
                        required
                        type="email"
                        value={email}
                    />
                    <TextField
                        autoComplete="new-password"
                        id="sign-up-password"
                        hint="Use at least 8 characters."
                        label="Create a password"
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder="At least 8 characters"
                        required
                        type="password"
                        value={password}
                    />
                    {status ? (
                        <p className="auth-status" role="status">
                            {status}
                        </p>
                    ) : null}
                    <Button className="auth-submit" disabled={isSubmitting} type="submit">
                        {isSubmitting ? "Creating account..." : "Create account"}
                    </Button>
                </form>
                <p className="auth-switch">
                    Already have an account? <Link href="/sign-in">Sign in</Link>
                </p>
            </section>
        </main>
    );
}
