# Graph Report - Omnis  (2026-12-26)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 366 nodes · 668 edges · 18 communities (16 shown, 2 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- createSupabaseServerClient
- states.tsx
- task.ts
- mobile/package.json
- compilerOptions
- package.json
- web/package.json
- service.ts
- vitest
- env.ts
- RoutePlaceholder
- api-contracts/package.json
- expo
- tasks/domain.ts
- .prettierrc.json
- config/package.json
- pnpm-workspace.yaml

## God Nodes (most connected - your core abstractions)
1. `createSupabaseServerClient()` - 41 edges
2. `next` - 17 edges
3. `vitest` - 17 edges
4. `Button()` - 14 edges
5. `RoutePlaceholder()` - 14 edges
6. `EmptyState()` - 12 edges
7. `ErrorState()` - 12 edges
8. `LoadingState()` - 11 edges
9. `getPublicEnv()` - 10 edges
10. `hasSupabaseConfig()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `TaskRecord` --references--> `TaskPriority`  [EXTRACTED]
  apps/web/lib/tasks/domain.ts → packages/api-contracts/src/task.ts
- `TaskRecord` --references--> `TaskStatus`  [EXTRACTED]
  apps/web/lib/tasks/domain.ts → packages/api-contracts/src/task.ts
- `POST()` --calls--> `createSupabaseServerClient()`  [EXTRACTED]
  apps/web/app/api/auth/sign-in/route.ts → apps/web/lib/supabase/server.ts
- `POST()` --calls--> `createSupabaseServerClient()`  [EXTRACTED]
  apps/web/app/api/auth/sign-out/route.ts → apps/web/lib/supabase/server.ts
- `GET()` --calls--> `createSupabaseServerClient()`  [EXTRACTED]
  apps/web/app/api/me/route.ts → apps/web/lib/supabase/server.ts

## Import Cycles
- None detected.

## Communities (18 total, 2 thin omitted)

### Community 0 - "createSupabaseServerClient"
Cohesion: 0.09
Nodes (38): POST(), signInSchema, POST(), GET(), PATCH(), actionSchema, DELETE(), PATCH() (+30 more)

### Community 1 - "states.tsx"
Cohesion: 0.09
Nodes (27): Error(), InboxPage(), InboxTask, metadata, RootLayout(), Loading(), progress(), Project (+19 more)

### Community 2 - "task.ts"
Cohesion: 0.12
Nodes (27): GET(), errorResponse(), GET(), POST(), insertTask(), listTasks(), ApiError, apiErrorCodeSchema (+19 more)

### Community 3 - "mobile/package.json"
Cohesion: 0.08
Nodes (26): App(), navigationItems, screenDescriptions, ScreenKey, styles, dependencies, expo@~54.0.0, expo-status-bar@~3.0.0 (+18 more)

### Community 4 - "compilerOptions"
Cohesion: 0.07
Nodes (25): compilerOptions, jsx, exclude, extends, include, compilerOptions, incremental, jsx (+17 more)

### Community 5 - "package.json"
Cohesion: 0.09
Nodes (27): devDependencies, eslint@^9.39.1, eslint-config-prettier@^10.1.8, prettier@^3.7.4, @types/node@^24.10.1, typescript@^5.9.3, @typescript-eslint/eslint-plugin@^8.47.0, @typescript-eslint/parser@^8.47.0 (+19 more)

### Community 6 - "web/package.json"
Cohesion: 0.10
Nodes (25): dependencies, next@^16.1.0, @omnis/api-contracts@workspace:*, react@^19.2.0, react-dom@^19.2.0, @supabase/ssr@^0.12.7, @supabase/supabase-js@^2.121.0, zod@^4.6.7 (+17 more)

### Community 7 - "service.ts"
Cohesion: 0.21
Nodes (10): POST(), captureRecord(), insertNonTaskRecord(), decideIdempotency(), hashRequest(), IdempotencyDecision, CaptureInput, captureSchema (+2 more)

### Community 8 - "vitest"
Cohesion: 0.21
Nodes (6): appSource, primaryRoutes, webAppPath, calculateProjectProgress(), ProjectProgress, vitest

### Community 9 - "env.ts"
Cohesion: 0.28
Nodes (9): dynamic, GET(), getPublicEnv(), hasSupabaseConfig(), PublicEnv, publicEnvSchema, createSupabaseBrowserClient(), config (+1 more)

### Community 10 - "RoutePlaceholder"
Cohesion: 0.25
Nodes (8): AreasPage(), CalendarPage(), KnowledgePage(), HomePage(), SearchPage(), SettingsPage(), RoutePlaceholder(), RoutePlaceholderProps

### Community 11 - "api-contracts/package.json"
Cohesion: 0.14
Nodes (14): dependencies, zod@^4.6.7, exports, ./capture, ./project, ./task, zod, main (+6 more)

### Community 12 - "expo"
Cohesion: 0.20
Nodes (9): package, expo, android, name, newArchEnabled, orientation, slug, userInterfaceStyle (+1 more)

### Community 13 - "tasks/domain.ts"
Cohesion: 0.39
Nodes (7): createTaskRecord(), isTaskOverdue(), ownsTask(), TaskRecord, transitionTask(), TaskPriority, TaskStatus

### Community 14 - ".prettierrc.json"
Cohesion: 0.25
Nodes (7): endOfLine, printWidth, semi, singleQuote, tabWidth, trailingComma, useTabs

### Community 16 - "config/package.json"
Cohesion: 0.50
Nodes (3): name, private, version

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `createSupabaseServerClient`, `states.tsx`, `task.ts`, `package.json`, `service.ts`, `env.ts`, `tasks/domain.ts`?**
  _High betweenness centrality (0.232) - this node is a cross-community bridge._
- **Should `createSupabaseServerClient` be split into smaller, more focused modules?**
  _Cohesion score 0.09333333333333334 - nodes in this community are weakly interconnected._
- **Why does `next` connect `createSupabaseServerClient` to `states.tsx`, `task.ts`, `web/package.json`, `service.ts`, `env.ts`?**
  _High betweenness centrality (0.187) - this node is a cross-community bridge._
- **Should `states.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09254901960784313 - nodes in this community are weakly interconnected._
- **Why does `@types/react` connect `mobile/package.json` to `web/package.json`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Should `task.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11553030303030302 - nodes in this community are weakly interconnected._
- **Should `mobile/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07862903225806452 - nodes in this community are weakly interconnected._