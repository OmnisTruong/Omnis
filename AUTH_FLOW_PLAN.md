# Context

Omnis already authenticates through Supabase Auth. The sign-in route calls `supabase.auth.signInWithPassword()` and stores the SSR session in Supabase cookies; protected API routes call `supabase.auth.getUser()` and scope records by the authenticated owner. The pages currently fetch their data client-side, but the shared shell does not guard unauthenticated page requests, and its logout control only links to `/sign-in` without calling the sign-out endpoint. This leaves users with a shell that can render before authentication and API calls that return 401 instead of showing the seeded owner data.

# Recommended approach

Keep the existing Supabase SSR/API architecture. Add a page-only authentication guard in `apps/web/middleware.ts`: allow `/sign-in`, `/sign-up`, auth APIs, health, and Next internals; redirect unauthenticated page requests to `/sign-in`; preserve API routes' existing JSON 401 responses. After successful sign-in, redirect to `/` with a full navigation so the new cookie is sent to middleware and data APIs.

Make the shell load `/api/me` once after mount, display the returned profile name, and replace the logout link with a button that calls `POST /api/auth/sign-out`, then navigates to `/sign-in`. Keep a safe fallback label while the profile is loading or unavailable. Do not add OAuth, password reset, a second auth system, or change database/RLS contracts in this change.

# Files to modify

- `apps/web/middleware.ts`: distinguish public pages, auth endpoints, and API routes; redirect unauthenticated page requests only.
- `apps/web/app/sign-in/page.tsx`: use a full redirect after successful sign-in and preserve a stable error state.
- `apps/web/components/shell/app-shell.tsx`: fetch `/api/me`, render the authenticated profile display name, and perform real POST sign-out.
- `apps/web/components/shell/shell.test.ts`: assert the shell contains the profile/sign-out behavior and public route guard conventions where practical.
- Add or extend auth route tests if the repository has a matching test pattern, covering successful sign-in cookie handling and sign-out behavior without exposing tokens.

# Verification

1. Run the focused shell/auth tests.
2. Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, and `pnpm test`.
3. Start the Web app with the preview workflow.
4. Verify an unauthenticated direct visit redirects to `/sign-in`.
5. Sign in with the confirmed Supabase user, verify `/` loads seeded Today data and navigate to Inbox, Tasks, Projects, Calendar, Knowledge, and Settings; inspect console and failed network requests.
6. Click logout, verify the session cookie is cleared and the user returns to `/sign-in`; verify direct access is guarded again.

# Safety

No Production database writes, schema changes, credential changes, or seed/cleanup operations are part of this implementation.
