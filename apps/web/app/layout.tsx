import type { Metadata } from "next";

import { AppShell } from "../components/shell/app-shell";

import "./globals.css";

export const metadata: Metadata = {
    title: "Omnis",
    description: "Personal Life OS"
};

/**
 * Provides the shared HTML shell for the Web application.
 *
 * @param {{ children: React.ReactNode }} props - Page content rendered inside the shell.
 * @returns {JSX.Element} The root HTML document.
 */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="vi">
            <body>
                <AppShell>{children}</AppShell>
            </body>
        </html>
    );
}
