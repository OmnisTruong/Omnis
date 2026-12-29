import type { Metadata } from "next";

import { AppShell } from "../components/shell/app-shell";

import "./globals.css";

export const metadata: Metadata = {
    title: "Omnis — Personal Life OS",
    description: "Không gian điều hành cuộc sống cá nhân của bạn"
};

/** Provides the shared HTML shell for the Web application. */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="vi">
            <head>
                <link href="https://fonts.googleapis.com" rel="preconnect" />
                <link crossOrigin="anonymous" href="https://fonts.gstatic.com" rel="preconnect" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Material+Symbols+Outlined:FILL@0..1&family=Spline+Sans+Mono:wght@500&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body>
                <AppShell>{children}</AppShell>
            </body>
        </html>
    );
}
