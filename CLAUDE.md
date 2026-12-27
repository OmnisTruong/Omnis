# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository commands

Requirements: Node.js 26+ and pnpm 11+. The pinned package manager is `pnpm@11.24.0`.

Run from the repository root:

```powershell
pnpm install
pnpm dev
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
```

Run one application:

```powershell
pnpm --filter @omnis/web dev
pnpm --filter @omnis/mobile start
```

Run one test file:

```powershell
pnpm exec vitest run apps/web/lib/profile-schema.test.ts
pnpm exec vitest run apps/web/components/shell/shell.test.ts
pnpm exec vitest run apps/mobile/App.test.ts
```

Run the Android Expo export from the mobile app directory:

```powershell
cd apps/mobile
pnpm exec expo config --json
pnpm exec expo export --platform android
```

## Architecture

Omnis is a single-user Personal Life OS. The target architecture is a modular monolith: Web and Android share concepts and API contracts, while the server remains the source of business rules and ownership checks.

- `apps/web/` — Next.js Web application and future application API.
    - `app/` contains App Router pages, route handlers, the root layout, loading/error boundaries, and the responsive Web shell.
    - `components/ui/` contains accessible presentation primitives and shared state components.
    - `components/shell/` contains navigation, Quick Add shell behavior, and route placeholders.
    - `lib/` contains environment validation, Supabase SSR/browser clients, and profile validation.
    - Auth/profile endpoints currently live under `app/api/auth/*`, `app/api/me`, and `app/api/health`.
- `apps/mobile/` — Expo/React Native Android daily companion. `index.ts` is the local Expo entry point; `App.tsx` currently owns the shell-level navigation and Quick Add UI.
- `packages/` — shared packages. Keep packages minimal and add abstractions only when a real consumer exists. `api-contracts` and `config` are currently placeholders.
- `supabase/` — PostgreSQL migrations, seed SQL, ownership/RLS assertions, and database setup notes.
- `tasks/` — product architecture plan, roadmap, task checklist, and implementation prompts. Follow the dependency order in `tasks/roadmap.md` and update `tasks/todo.md` after completing a task.

The P0 flow is:

```text
Capture → Inbox → Organize → Plan → Act → Review
```

The seven Life Areas are shared classification/navigation contexts, not seven specialist applications. Do not add empty specialist dashboards or duplicate Task/Note/Reminder systems for each area.

## Important repository rules

- Before changing Next.js Web code, read the relevant installed guide under `apps/web/node_modules/next/dist/docs/`; this repository's `apps/web/AGENTS.md` explicitly warns that the installed Next.js version has breaking changes.
- Preserve the modular-monolith boundary. Clients should call application APIs for business operations; business rules must not be duplicated in Web and Mobile.
- Personal records must be scoped to the authenticated owner. Supabase RLS is defense in depth, not a replacement for server-side ownership validation.
- Keep `scheduled_at` separate from `due_at`; use `timestamptz` for instants and `date` for date-only concepts.
- Inbox is a filtered view of Tasks with `status = inbox`, not a separate entity.
- Do not use blanket cascade deletion for historical personal records. Project deletion must not silently delete its Tasks.
- Reminder delivery and retry paths must be idempotent.
- Do not add microservices, queues, search clusters, vector databases, offline write sync, or specialist domain packs without a measured need and an updated plan.

## Code conventions

- TypeScript/JavaScript uses 4 spaces, LF line endings, double quotes, semicolons, and a final newline. JSON uses 2 spaces.
- Prefer `const`; use `let` only when reassignment is required; never use `var`.
- Use `===`/`!==`, braces for control flow, early returns, and no more than four nesting levels where practical.
- Add JSDoc to function declarations, methods, and classes. Test functions are exempt.
- Sort imports: builtin, external, internal, parent, sibling, index. Avoid duplicate and circular imports.
- Await, return, or catch Promises; reject with an `Error` object.
- Add short Vietnamese comments when business, security, timezone, transaction, idempotency, retry, soft-delete, or state-transition intent is not obvious. Explain why the block exists, not what obvious syntax does. Comments do not replace validation or tests.
- Keep API errors structured and generic at public boundaries; do not expose internal errors or secrets.

## Verification expectations

For a code change, run the narrowest relevant test while iterating and then the full repository checks before reporting completion:

```text
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

For browser-facing Web changes, also verify the running page in a real browser: route/direct-refresh behavior, responsive layout, accessibility tree, console, and failed network requests. For Mobile changes, run `expo config` and `expo export --platform android`; emulator/device and TalkBack checks remain separate when no device is available.
