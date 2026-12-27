# Omnis

Omnis is a personal Life OS for capturing, organizing, planning, acting and reviewing everyday commitments.

## Workspace

```text
apps/web       Next.js web application and future application API
apps/mobile    Expo Android companion
packages/      Shared configuration and contracts added as consumers require them
tasks/         Product plan, roadmap, tasks and implementation prompts
```

## Requirements

- Node.js 26+
- pnpm 11+

## Commands

```powershell
pnpm install
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
pnpm dev
```

Run one application directly:

```powershell
pnpm --filter @omnis/web dev
pnpm --filter @omnis/mobile start
```

## Code conventions

- Use 4 spaces, LF line endings, double quotes, semicolons and a final newline.
- Use 2 spaces in JSON files.
- Prefer `const`; use `let` only when reassignment is required; never use `var`.
- Use `===`/`!==`, braces for control flow and early returns.
- Keep nesting at four levels or fewer and split long lines/functions when needed.
- Add JSDoc to function declarations, methods and classes. Test functions are exempt.
- Sort imports: builtin, external, internal, parent, sibling, index.
- Await, return or catch every Promise; reject with an `Error` object.
- Add short Vietnamese comments when business, security, timezone, transaction, idempotency, retry or state-transition intent is not obvious.

Comments should explain what a block protects or why it exists, not restate obvious syntax. Comments never replace validation or tests.

## Scope rule

The current bootstrap contains no business features. Follow [tasks/roadmap.md](tasks/roadmap.md), [tasks/todo.md](tasks/todo.md) and [tasks/plan.md](tasks/plan.md) before implementing the next task.
