"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { Button } from "../../components/ui/button";
import { TextField } from "../../components/ui/text-field";

export default function SignInPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [status, setStatus] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSubmitting(true);
        setStatus("");

        try {
            const response = await fetch("/api/auth/sign-in", {
                body: JSON.stringify({ email, password }),
                headers: { "Content-Type": "application/json" },
                method: "POST"
            });
            const result = await response.json();

            if (!response.ok) {
                setStatus(result.error?.message ?? "Could not sign in.");
                return;
            }

            const next = new URLSearchParams(window.location.search).get("next");
            window.location.assign(next?.startsWith("/") ? next : "/");
        } catch {
            setStatus("Could not connect. Try again.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main className="auth-page">
            <section className="auth-card" aria-labelledby="sign-in-title">
                <div className="auth-mark" aria-hidden="true">
                    O
                </div>
                <p className="auth-kicker">Personal Life OS</p>
                <h1 id="sign-in-title">Welcome back.</h1>
                <p className="auth-intro">Make space for what matters today.</p>
                <form className="auth-form" onSubmit={handleSubmit}>
                    <TextField
                        autoComplete="email"
                        id="sign-in-email"
                        label="Email address"
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="you@example.com"
                        required
                        type="email"
                        value={email}
                    />
                    <TextField
                        autoComplete="current-password"
                        id="sign-in-password"
                        label="Password"
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder="Enter your password"
                        required
                        type="password"
                        value={password}
                    />
                    {status ? (
                        <p className="auth-status" role="alert">
                            {status}
                        </p>
                    ) : null}
                    <Button className="auth-submit" disabled={isSubmitting} type="submit">
                        {isSubmitting ? "Signing in..." : "Sign in"}
                    </Button>
                </form>
                <p className="auth-switch">
                    New to Omnis? <Link href="/sign-up">Create an account</Link>
                </p>
            </section>
        </main>
    );
}
