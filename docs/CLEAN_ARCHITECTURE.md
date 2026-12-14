# ERP Frontend Architecture — Modular Clean Architecture

> **Status: proposed target architecture.** The repository is mid-migration and does **not** yet
> follow every rule below. Everything marked **Current state** is verified against the working tree
> at commit `5f0df84` (branch `feat/refactor-coding`, 2026-12-14) — file counts, dependency
> directions and security behaviour are evidence-based, not aspirational.
>
> **Enforced today:** Phase 2 (domain/shared rules) and Phase 8 (feature/app boundaries, feature
> public API, dependency-cycle check). See [§5](#5-forbidden-imports--target) and
> [§16](#16-architecture-enforcement-and-quality--target).
>
> **Legend**
>
> - **Target** — the rule to follow for new code and for migrated modules.
> - **Current state** — what the code does today, with the file that proves it.
> - No code is described as compliant unless it was checked.

## Table of contents

1. [Reading guide: current vs target](#0-reading-guide-current-vs-target)
2. [System Context](#1-system-context--target)
3. [Folder Architecture](#2-folder-architecture--target)
4. [Layer Architecture](#3-layer-architecture--target)
5. [Import Rules](#4-import-rules--target)
6. [Forbidden Imports](#5-forbidden-imports--target)
7. [Bootstrap / Provider Tree](#6-bootstrap--provider-tree--target)
8. [Store Anatomy](#7-store-anatomy--target)
9. [Request and Cache Flow](#8-request-and-cache-flow--target)
10. [Authentication and RBAC](#9-authentication-and-rbac--target)
11. [Route Resolution and Guards](#10-route-resolution-and-guards--target)
12. [Section Access Resolution](#11-section-access-resolution--target)
13. [Permission Storage Synchronization](#12-permission-storage-synchronization--target)
14. [Route Modules](#13-route-modules--target)
15. [Feature Module Anatomy — Projects](#14-feature-module-anatomy--target-projects)
16. [State Ownership](#15-state-ownership--target)
17. [Architecture Enforcement and Quality](#16-architecture-enforcement-and-quality--target)
18. [Architecture Principles](#17-architecture-principles--target)
19. [Migration Plan](#18-migration-plan)
20. [Appendix A — Evidence Map](#appendix-a--evidence-map)
21. [Appendix B — Decisions Required](#appendix-b--decisions-required)

---

## 0. Reading guide: current vs target

### As-is snapshot (verified)

| Area | Files (`*.ts` / `*.tsx`) |
| --- | ---: |
| `src/pages` | 611 |
| `src/components` | 102 |
| `src/shared` | 81 |
| `src/store` | 36 |
| `src/hooks` | 11 |
| `src/domain` | 9 |
| `src/services` | 9 |
| `src/config` | 4 |
| `src/utils` | 12 |
| `src/types` | 12 |
| `src/context` | 2 |
| `src/providers` | 2 |
| `src/i18n` | 2 |
| `src/features` | 3 (`documents` + public `index.ts`) |
| `src/theme` | 1 |
| `src/infrastructure` | 1 |
| **Total** | **901** |

Business code is still organised **by technical kind** (`pages/`, `components/`, `store/api/`,
`services/`), not by feature. A single feature — e.g. Projects — is spread over at least six
locations:

```text
src/pages/projects/                    49 files   route module + tabs + modals + page components
src/components/projects/               25 files   "reusable" project widgets (only pages/projects imports them)
src/domain/projects/projectProgress.ts  1 file    pure progress rules
src/store/api/projectApiSlice.ts        1 file    RTK Query endpoints
src/services/projectService.ts          1 file    imperative client
src/features/documents/                 3 files   project document API + public index.ts
```

### Current vs target — at a glance

| Area | Current (verified) | Target |
| --- | --- | --- |
| Session storage | JWT in `localStorage.token`, sent as `Authorization: Bearer` (`src/store/api/apiSlice.ts`) | HttpOnly + Secure cookie session, CSRF protection |
| Gemini AI | Browser calls `generativelanguage.googleapis.com` directly; key from `VITE_GEMINI_API_KEY` or Redux state persisted in `localStorage` (`src/services/geminiService.ts`, `src/store/slices/settingsSlice.ts`) | Backend AI service; no key in the browser |
| Permission source of truth | `localStorage`: `erp_page_permissions`, `erp_roles`, `erp_sections_config` drive section/page access | Backend permission snapshot; browser storage is cache only |
| Permission state owner | `AuthContext` (mirrors to `localStorage`) **and** `permissionSlice` endpoints | One owner |
| Folder structure | By technical kind; 900 files | By feature (`src/features/<module>/…`) |
| Router | Monolithic `src/pages/index.tsx`: 28 lazy modules, 32 routes, inline `allowedMap` gating | `src/app/router` + per-feature route modules |
| Error boundary | `ErrorBoundary` **inside** `App`, wrapping `<Routes>` (`src/App.tsx`) | Root boundary outside `App` |
| Domain ↔ Shared | `domain → shared/types` allowed, every other shared import forbidden; `shared` cannot import domain, features or app | Same rule |
| Boundary enforcement | Domain, shared, components, store+services, **features and app** rules in `eslint.config.js`; feature internals only importable through `index.ts`; `npm run check:cycles` | Wire cycle check into CI; keep rules green |
| Lint backlog | 400 errors / 20 warnings (verified), mostly `no-explicit-any`, 0 boundary violations | 0 errors / 0 warnings |
| Dev permissions tooling | Vite plugin inside `vite.config.ts`; writes `.erp_permissions.json`, which is **tracked in git** | `dev-tools/permissions-sync/`, git-ignored |
| Cross-tab sync | Two channels: `aether_erp_events` (data invalidation) and `erp_permissions_channel` (permissions) | One invalidation contract, explicit fallbacks |
| Tests | 27 `node:test` cases (permissions, section access, project progress) | Plus auth/permission integration and route-access tests |
| Feature independence | `components/projects` is imported only by `pages/projects`; 5 files have no importers at all | Each feature owns its UI and exposes a public `index.ts` |

### As-is bootstrap (verified)

```mermaid
flowchart TB
  main["main.tsx"] --> sync["startPermissionStorageSync()"]
  main --> strict["StrictMode"]
  strict --> br["BrowserRouter"]
  br --> providers["AppProviders"]
  providers --> redux["Redux Provider"]
  redux --> i18n["I18nProvider"]
  i18n --> antd["AntdProvider"]
  antd --> auth["AuthProvider"]
  auth --> app["App"]
  app --> eb["ErrorBoundary (inside App)"]
  eb --> susp["Suspense"]
  susp --> routes["Routes"]
  routes --> prot["ProtectedApp"]
  prot --> layout["AppLayout"]
  layout --> guard["PageAccessGuard"]
  guard --> outlet["Outlet"]
```

---

## 1. System Context — Target

**Key changes**

- Gemini API is called **through the backend**; the browser never holds an AI key.
- Authentication uses a secure session strategy (HttpOnly/Secure cookie where the backend supports
  it, with explicit CSRF protection — or a documented bearer/refresh strategy if it does not).
- Vite permission synchronization is **development-only**.
- Browser storage is **not** the authority for permissions.

```mermaid
flowchart LR
  user(["User"])

  subgraph browser["Browser — React SPA"]
    app["React 19 + Vite<br/>admin-erp-frontend"]
    state["Redux Toolkit<br/>RTK Query + App State"]
    auth["Auth Session<br/>AuthContext"]
    storage[("Browser Storage<br/>UI preferences · drafts")]
    bc[("BroadcastChannel<br/>permission invalidation")]
  end

  subgraph backend["ERP Backend"]
    api["ERP Backend API<br/>/api/*"]
    rbac["Authentication + RBAC"]
    ai["AI Integration Service"]
  end

  gemini["Gemini API"]

  subgraph development["Development Only"]
    plugin["Vite permissions-sync plugin"]
    json[(".erp_permissions.json")]
  end

  user --> app
  app <--> state
  app <--> auth
  app <--> storage
  app <--> bc

  state <-->|"RTK Query · HTTP"| api
  auth <-->|"Secure session"| api
  api --> rbac
  api --> ai
  ai <-->|"Server-side integration"| gemini

  plugin -.->|"Development only"| app
  plugin <--> json
```

> **Current state**
>
> - `src/store/api/apiSlice.ts` reads `localStorage.getItem('token')` and sets
>   `authorization: Bearer <token>` in `prepareHeaders`.
> - `src/services/geminiService.ts` builds
>   `https://generativelanguage.googleapis.com/…:generateContent?key=…` and calls it with `fetch`
>   from the browser. The key comes from `VITE_GEMINI_API_KEY`, from the user-entered key saved via
>   `setGeminiApiKey`, or from the same value persisted to `localStorage` by `settingsSlice`.
> - `src/vite.config.ts` registers `permissionsSyncPlugin` with a `configureServer` hook (dev only
>   by construction), but writes `.erp_permissions.json` to the repository root and that file is
>   **committed** (`git ls-tree HEAD` lists it). The latest commit, `5f0df84`, only reformatted it.
>
> **Rule:** treat the API key and the committed permission snapshot as security debt, not as
> configuration. See [Appendix B](#appendix-b--decisions-required).

---

## 2. Folder Architecture — Target

This is the main structural change. New and migrated features are organised together; existing
files may stay where they are until their feature is migrated. **Do not move 900 files at once.**

```text
admin-erp-frontend/
│
├── public/
│   └── assets/
│
├── src/
│   │
│   ├── app/                           # Application initialization
│   │   ├── providers/
│   │   │   ├── AppProviders.tsx
│   │   │   ├── ReduxProvider.tsx
│   │   │   ├── AuthProvider.tsx
│   │   │   └── AntdProvider.tsx
│   │   │
│   │   ├── router/
│   │   │   ├── AppRouter.tsx
│   │   │   ├── routes.tsx
│   │   │   └── lazyRoutes.ts
│   │   │
│   │   ├── guards/
│   │   │   ├── ProtectedRoute.tsx
│   │   │   ├── PageAccessGuard.tsx
│   │   │   └── PermissionGuard.tsx
│   │   │
│   │   └── store/
│   │       ├── store.ts
│   │       ├── rootReducer.ts
│   │       ├── baseQuery.ts
│   │       └── api/
│   │           └── apiSlice.ts
│   │
│   ├── features/                      # Business feature modules
│   │   ├── auth/
│   │   │   ├── pages/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── api/
│   │   │   ├── services/
│   │   │   └── index.ts
│   │   │
│   │   ├── projects/
│   │   │   ├── pages/
│   │   │   ├── components/
│   │   │   ├── tabs/
│   │   │   ├── modals/
│   │   │   ├── hooks/
│   │   │   ├── api/
│   │   │   ├── services/
│   │   │   ├── domain/
│   │   │   ├── utils/
│   │   │   ├── config/
│   │   │   └── index.ts
│   │   │
│   │   ├── payroll/
│   │   ├── employees/
│   │   ├── permissions/
│   │   ├── inventory/
│   │   ├── finance/
│   │   ├── documents/
│   │   ├── hiring/
│   │   ├── attendance/
│   │   ├── operations/
│   │   └── analytics/
│   │
│   ├── domain/                        # Pure business rules
│   │   ├── permissions/
│   │   │   ├── permissionRules.ts
│   │   │   ├── roleNormalization.ts
│   │   │   └── sectionAccess.ts
│   │   ├── projects/
│   │   ├── payroll/
│   │   └── employees/
│   │
│   ├── shared/                        # Generic reusable code
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── layout/
│   │   │   └── feedback/
│   │   ├── hooks/
│   │   ├── utils/
│   │   ├── constants/
│   │   ├── types/
│   │   └── validators/
│   │
│   ├── infrastructure/                # Technical integrations
│   │   ├── http/
│   │   ├── storage/
│   │   ├── monitoring/
│   │   └── browser/
│   │
│   ├── config/
│   ├── i18n/
│   ├── theme/
│   ├── assets/
│   ├── App.tsx
│   ├── main.tsx
│   └── vite-env.d.ts
│
├── dev-tools/
│   └── permissions-sync/
│
├── .env
├── .gitignore
├── eslint.config.js
├── index.html
├── package.json
└── package-lock.json
```

**Folder ownership rules**

| Directory | What belongs here |
| --- | --- |
| `app/` | Bootstrap, router, providers, global store |
| `features/` | Complete business modules |
| `domain/` | Pure business rules and models |
| `shared/` | Generic reusable UI and utilities |
| `infrastructure/` | Browser, storage, HTTP integrations |
| `config/` | Application configuration |
| `dev-tools/` | Development-only tooling |

> **Current state:** the feature tree is in place. `src/pages/` and `src/components/` are gone; all
> page-level modules now live under `src/features/` (`analytics`, `attendance`, `auth`, `documents`,
> `employees`, `finance`, `hiring`, `inventory`, `operations`, `permissions`, `projects`), each with a
> public `index.ts`. `src/app/` holds `store/`, `providers/`, `guards/` and `router/`. Remaining
> pre-migration code: `src/hooks/*` (thin re-export shims plus cross-cutting hooks), `src/domain/`,
> `src/services/`, `src/infrastructure/`, `src/config/` and `src/shared/`.
>
> `features/analytics/pages/stats` is **not imported or routed anywhere** - decide whether to keep it
> or delete it as dead code.

---

## 3. Layer Architecture — Target

The important change: **Shared becomes independent of business-specific domain modules** in the
target. Today the ESLint rule is the other way round (see [§5](#5-forbidden-imports--target)).

```mermaid
flowchart TB
  subgraph PRES["PRESENTATION LAYER"]
    pages["Feature Pages"]
    comps["Feature Components"]
    widgets["Shared UI Components"]
  end

  subgraph APP["APPLICATION LAYER"]
    hooks["Feature Hooks / Use Cases"]
    providers["Providers / Application Services"]
    guards["Route and Permission Guards"]
  end

  subgraph DOMAIN["DOMAIN LAYER"]
    perm["Permissions"]
    projects["Projects"]
    payroll["Payroll"]
    employees["Employees"]
  end

  subgraph INFRA["INFRASTRUCTURE LAYER"]
    api["RTK Query / API Adapters"]
    storage["Storage Adapters"]
    clients["HTTP / External Clients"]
  end

  subgraph SHARED["SHARED KERNEL"]
    utils["Generic Utilities"]
    types["Generic Types"]
    validators["Generic Validators"]
    ui["Generic UI Primitives"]
  end

  pages --> comps
  pages --> hooks
  pages --> guards
  comps --> hooks
  comps --> widgets

  hooks --> perm
  hooks --> projects
  hooks --> payroll
  hooks --> api
  hooks --> storage

  api --> perm
  api --> projects
  storage --> perm

  pages --> utils
  comps --> ui
  hooks --> utils
  perm --> types
  projects --> types
  payroll --> types
```

Intended rules:

- Domain depends only on itself and generic Shared code.
- Shared never imports features or domain-specific business logic.
- Infrastructure implements technical integrations.
- Application coordinates domain rules and infrastructure.
- Presentation displays application results.

For stricter Clean Architecture, define interfaces in the application/domain layer and have
infrastructure implement them.

> **Current state:** `domain/` (9 files: permissions, payroll, projects), `infrastructure/`
> (1 file: `permissions/permissionStorage.ts`) and `shared/` (81 files) exist, but `shared` holds
> domain-adjacent code and `app/` does not exist. No domain file imports Shared today, and no Shared
> file imports Domain today — the target rule can be adopted without moving code.

---

## 4. Import Rules — Target

These rules should be enforced through ESLint.

```mermaid
flowchart TB
  domain["DOMAIN"]
  shared["SHARED"]
  infra["INFRASTRUCTURE"]
  app["APPLICATION"]
  features["FEATURES"]
  presentation["PRESENTATION"]

  domain --> shared
  infra --> domain
  infra --> shared

  app --> domain
  app --> shared
  app --> infra

  features --> app
  features --> domain
  features --> shared

  presentation --> features
  presentation --> app
  presentation --> domain
  presentation --> shared
```

**Recommended restrictions**

| From | Forbidden imports |
| --- | --- |
| Domain | React, Ant Design, Redux, pages, features |
| Shared | Domain, features, app |
| Infrastructure | Pages, components, features |
| Application | Pages, presentation components |
| Features | Internal files of other features |
| Presentation | Pages importing other pages |

For cross-feature communication, use public feature APIs rather than importing internal
implementation files.

> **Clarifications for this repository**
>
> - In the target tree, feature pages/components **are** presentation code that lives inside
>   `features/<module>/`. The separate `PRESENTATION` row applies to the app shell (`src/app/router`,
>   `src/app/providers`) and `shared/components`. Where the diagrams disagree, the folder ownership
>   rules in [§2](#2-folder-architecture--target) win.
> - `src/app` cannot be treated as one dependency unit: `app/router` imports feature public routes,
>   while `app/store` is imported by feature API modules (`injectEndpoints`). Keep those entry points
>   separate, or move the base API into `infrastructure/http` to remove the cycle risk entirely.

---

## 5. Forbidden Imports — Target

```mermaid
flowchart LR
  domain["domain"]
  shared["shared"]
  infra["infrastructure"]
  app["app"]
  feature["features"]
  ui["presentation"]

  domain -.->|"FORBIDDEN"| ui
  domain -.->|"FORBIDDEN"| app
  domain -.->|"FORBIDDEN"| infra

  shared -.->|"FORBIDDEN"| feature
  shared -.->|"FORBIDDEN"| domain
  shared -.->|"FORBIDDEN"| app

  infra -.->|"FORBIDDEN"| ui
  infra -.->|"FORBIDDEN"| feature

  app -.->|"FORBIDDEN"| ui

  feature -.->|"FORBIDDEN"| other["Other feature internals"]
```

Note: the `domain → infra` restriction is intentional. Domain defines business rules and contracts;
infrastructure provides implementations.

**Current enforcement in `eslint.config.js`** (Phase 2 + 8 applied)

| Scope | Enforced today |
| --- | --- |
| All `src/**` | `@/features/*/**` is a hard error — a feature is only importable through its public `index.ts` |
| `src/domain/**` | Forbids pages, components, store, services, hooks, context, providers, config, utils, infrastructure, features, app, React, AntD, Redux, React Router. `@/shared/types` is the **only** allowed shared import |
| `src/shared/**` | Forbids pages, store, services, hooks, context, providers, infrastructure, **domain**, **features**, **app** |
| `src/components/**` | Forbids pages, features, app |
| `src/services/**`, `src/store/**` | Forbids pages, components, features, app, React, AntD |
| `src/features/**` | Forbids legacy pages; allows `components/ui` but no other shared components |
| `src/app/**` | Forbids legacy pages; composes feature public APIs only |

> **Current state:** all rules are errors (not warnings). Full-repo lint reports **0
> `no-restricted-imports` violations** and the dependency-cycle check reports **0 cycles across 921
> modules scanned** (`.d.ts` files are excluded). `src/app/**` is populated (`store`, `providers`,
> `guards`, `router`) and its boundary block is enforced. The comment in
> `eslint.config.js` points to this document.
>
> **Inside a feature, use relative imports** (`./`, `../`). The absolute
> `@/features/<name>/…` form is treated as a cross-feature deep import and is rejected.

---

## 6. Bootstrap / Provider Tree — Target

Move the root `ErrorBoundary` **outside** `App` so it can catch errors thrown by `App` itself. Add
feature-level boundaries where a module has independent failure modes (e.g. dashboards, AI drawer).

```mermaid
flowchart TB
  html["index.html · #root"]
  main["main.tsx"]
  sync["startPermissionStorageSync()"]
  strict["StrictMode"]
  error["Root ErrorBoundary"]
  router["BrowserRouter"]
  providers["AppProviders"]

  redux["Redux Provider"]
  i18n["I18nProvider"]
  antd["AntdProvider"]
  auth["AuthProvider"]

  app["App"]
  suspense["Suspense · LoadingScreen"]
  routes["AppRouter"]
  protected["ProtectedRoute"]
  layout["AppLayout"]
  guard["PageAccessGuard"]
  outlet["Feature Module"]

  html --> main --> sync --> strict
  strict --> error
  error --> router --> providers
  providers --> redux --> i18n --> antd --> auth
  auth --> app --> suspense --> routes
  routes --> protected --> layout --> guard --> outlet
```

> **Current state:** `src/App.tsx` renders `<ErrorBoundary>` **inside** `App`, wrapping
> `<Suspense>` and `<Routes>`. A render error in `App` itself (or in the providers) is uncaught.
> `AppProviders` order is Redux → I18n → AntD → Auth (`src/providers/index.tsx`). `main.tsx` calls
> `startPermissionStorageSync()` before `createRoot`, unconditionally in all builds.

---

## 7. Store Anatomy — Target

Make the store structure explicit and give permission state **one** owner.

```mermaid
flowchart TB
  store["configureStore()"]

  store --> api["apiSlice"]
  store --> app["appSlice"]
  store --> settings["settingsSlice"]
  store --> permissions["permissionSlice"]

  api --> base["baseQueryWithReauth"]
  base --> fetch["fetchBaseQuery"]
  base --> refresh["Session refresh / reauthentication"]
  base --> logout["401 → clear session → login"]

  api --> tags["Cache tag types"]
  api --> endpoints["Injected endpoint modules"]

  endpoints --> auth["authApi"]
  endpoints --> project["projectApi"]
  endpoints --> payroll["payrollApi"]
  endpoints --> employee["employeeApi"]
  endpoints --> others["Other feature APIs"]

  endpoints --> hooks["Generated RTK Query hooks"]
```

**Recommended state responsibilities**

| State | Owner |
| --- | --- |
| Backend data and caching | `apiSlice` (RTK Query) |
| Global application UI state | `appSlice` |
| Theme, accent, density | `settingsSlice` |
| Permission snapshot and loading status | `permissionSlice` **or** Auth session — pick one |
| Authentication session | `AuthContext` (or a Redux session owner, if migrated) |

Do not duplicate permission state between `AuthContext` and Redux.

> **Current state: a real duplication.**
>
> - `src/context/AuthContext.tsx` loads `token`, `user`, `erp_permissions`, `erp_roles_list`,
>   `erp_team_scopes`, `erp_is_superadmin` from `localStorage`, calls
>   `useLazyGetMyPermissionsQuery()` (`/feature-permissions/my`), then **writes the result back to
>   `localStorage`**.
> - `src/store/api/permissionSlice.ts` exposes `getFeaturePermissions`, `getMyPermissions`,
>   `toggleFeature` and more, with the `Permissions` cache tag.
> - `src/store/slices/settingsSlice.ts` persists the full settings state — including
>   `geminiApiKey` — to `localStorage` under one key.
> - `src/services/syncService.ts` maps broadcast events to cache tags and dispatches
>   `apiSlice.util.invalidateTags` (debounced 250 ms).
>
> **Target:** permission snapshot lives in Redux (or Auth session), is refreshed from the backend,
> is mirrored to storage only as non-authoritative cache, and is never split across both owners.

---

## 8. Request and Cache Flow — Target

```mermaid
flowchart TB
  page["Feature Page"]
  hook["Generated RTK Query Hook"]
  endpoint["Feature API Endpoint"]
  base["Base Query"]
  auth["Session / Authorization"]
  backend["ERP Backend"]
  cache[("RTK Query Cache")]
  mutation["Mutation"]
  tags["Invalidates Cache Tags"]

  page --> hook
  hook --> endpoint
  endpoint --> base
  base --> auth
  auth --> backend

  backend --> base
  base --> cache
  cache --> hook
  hook --> page

  page --> mutation
  mutation --> backend
  mutation --> tags
  tags --> cache
  cache -->|"Refetch subscribed queries"| hook
```

Document and standardise:

- Standardised error responses (one error shape for UI).
- Session-expiration handling (single reauthentication path).
- Request cancellation (abort on unmount / navigation).
- Cache invalidation rules per feature (tags, not manual refetch).
- Retry policy (idempotent reads only).
- Concurrent reauthentication handling (queue or fail-fast).

> **Current state:** `baseQueryWithReauth` exists (`src/store/api/apiSlice.ts`), but the error shape is
> still endpoint-specific. `src/shared/utils/apiError.ts` exists as a partial helper; not all call
> sites use it. There is no global retry or cancellation policy.

---

## 9. Authentication and RBAC — Target

The biggest change: **separate authentication, permission loading and authorization decisions.**

```mermaid
sequenceDiagram
  autonumber
  participant U as User
  participant L as Login Page
  participant API as Auth API
  participant BE as ERP Backend
  participant AC as Auth Provider
  participant PS as Permission State
  participant H as usePermission
  participant D as Domain Permissions
  participant G as Route Guards

  U->>L: Submit credentials
  L->>API: login()
  API->>BE: Authenticate
  BE-->>API: Session established
  API-->>AC: Session result
  AC->>PS: Initialize permission loading
  PS->>BE: Fetch current permissions
  BE-->>PS: Roles + permissions + scopes
  PS->>PS: Store permission snapshot

  H->>PS: Read permission state
  H->>D: Evaluate permission rules
  D-->>H: Allow / Deny
  H-->>G: Authorization result
  G-->>U: Render / Forbidden403
```

**Security rules**

1. Never trust permissions stored in browser storage as authoritative.
2. Never rely on frontend guards for backend security.
3. The backend must validate every protected operation.
4. Handle session expiry and permission revocation.
5. Keep temporary onboarding and password-change restrictions explicit.

> **Current state:**
>
> - Login writes `token` and `user` to `localStorage`; every request sends a bearer header.
> - Section/page visibility is computed from **client-side configuration** in `localStorage`.
> - `useSectionAccess()` (`src/hooks/useSectionAccess.ts`) reads
>   `getStoredRoleDefinitions()` and `getStoredSectionVisibility()`, then calls the pure
>   `buildSectionAccessMap()` from `src/domain/permissions/sectionAccess.ts`.
> - `usePermission()` delegates to `AuthContext` (`hasPermission`, `isSuperadmin`, `roles`,
>   `teamScopes`).
> - `canAccessPage()` from `src/domain/permissions/pageAccess.ts` is still used by
>   `src/components/layout/sidebar/Sidebar.tsx` for per-child sidebar filtering.
>
> The **domain rules are solid**; the authority and the state owner are the problem.

---

## 10. Route Resolution and Guards — Target

```mermaid
flowchart TB
  url["Incoming URL"]
  routes["AppRouter"]
  isPublic{"Public route?"}

  publicPages["Login / Signup / Forgot Password"]
  protected["ProtectedRoute"]

  sessionLoading{"Session loading?"}
  isAuthed{"Authenticated?"}
  needsOnboarding{"Onboarding required?"}
  layout["AppLayout"]

  permLoading{"Permissions loading?"}
  sectionAllowed{"Section permitted?"}

  feature["Feature Page"]
  forbidden["Forbidden403"]
  login["Redirect to Login"]
  setup["Onboarding Setup"]
  spinner["Loading Screen"]

  url --> routes
  routes --> isPublic
  isPublic -->|"Yes"| publicPages
  isPublic -->|"No"| protected

  protected --> sessionLoading
  sessionLoading -->|"Yes"| spinner
  sessionLoading -->|"No"| isAuthed

  isAuthed -->|"No"| login
  isAuthed -->|"Yes"| needsOnboarding

  needsOnboarding -->|"Yes"| setup
  needsOnboarding -->|"No"| layout

  layout --> permLoading
  permLoading -->|"Yes"| spinner
  permLoading -->|"No"| sectionAllowed

  sectionAllowed -->|"Yes"| feature
  sectionAllowed -->|"No"| forbidden
```

> **Current state:** the flow is equivalent but implemented in two places:
>
> - `src/App.tsx` → `ProtectedApp`: loading → authenticated → onboarding → `AppLayout`.
> - `src/pages/index.tsx`: **all 32 feature routes** plus `const allowedMap = useSectionAccess()`
>   with inline `allowedMap['Inventory'] ? <InventoryModule /> : <Navigate to="/" replace />`
>   decisions. It holds **28 `React.lazy` imports**.
> - `AppLayout` wraps `<Outlet />` in `PageAccessGuard`
>   (`src/components/layout/PageAccessGuard.tsx`), which evaluates `canAccessPage` against the
>   current location.
>
> The target splits this into `app/router` (route table), `app/guards` (policy) and per-feature
> route modules (navigation declaration only).

---

## 11. Section Access Resolution — Target

Use a single permission resolution pipeline.

```mermaid
flowchart TB
  user["Authenticated User"]
  permission["Permission Snapshot"]
  roles["Role Definitions"]
  visibility["Section Configuration"]

  hook["useSectionAccess()"]

  domain["domain/permissions"]
  pure["buildSectionAccessMap()"]

  result["Section Access Map"]
  router["PageAccessGuard"]
  sidebar["Sidebar"]
  backend["Backend Authorization"]

  user --> hook
  permission --> hook
  roles --> hook
  visibility --> hook

  hook --> domain
  domain --> pure
  pure --> result

  result --> router
  result --> sidebar

  user --> backend
  permission -->|"Server-side authorization data"| backend
```

The browser's access map controls navigation and rendering. The backend independently determines
whether the requested operation is permitted.

> **Current state:** the pure pipeline exists, but two of its four inputs come from `localStorage`
> (`getStoredRoleDefinitions`, `getStoredSectionVisibility`). `Sidebar.tsx` additionally reads
> `storedPagePermissions` and calls `canAccessPage` per navigation item. Both should read the same
> server-derived snapshot after migration.

---

## 12. Permission Storage Synchronization — Target

Use `BroadcastChannel` as an **invalidation mechanism**, not as a permission database.

```mermaid
sequenceDiagram
  autonumber
  participant A as Admin Tab
  participant API as ERP Backend
  participant ST as Permission State
  participant LS as localStorage
  participant BC as BroadcastChannel
  participant B as Other Tab

  A->>API: Update permissions
  API-->>A: Update successful
  A->>ST: Update local snapshot
  A->>BC: permissions_updated
  BC-->>B: Invalidation event

  B->>API: Fetch latest permissions
  API-->>B: Current permissions
  B->>ST: Replace permission snapshot
  B->>B: Re-evaluate guards
  B->>B: Refresh sidebar

  Note over LS: Optional non-sensitive cache<br/>Never authoritative
```

Also implement:

- `BroadcastChannel` fallback (`storage` event).
- Listener cleanup.
- Event validation (never trust arbitrary postMessage payloads).
- Handling of stale or revoked permissions.
- Session-expiration handling.

> **Current state:** `localStorage` **is** the permission database for section configuration, and the
> Vite plugin is the editor for it. Two different channels are in use:
>
> - `erp_permissions_channel` — `src/infrastructure/permissions/permissionStorage.ts`
>   (`startPermissionStorageSync`, `saveStoredPagePermissions`, `syncRemotePermissions`).
> - `aether_erp_events` — `src/services/syncService.ts` (data-tag invalidation).
>
> The target contract is: one event (`permissions_updated`), each tab refetches from the backend,
> storage is a cache at most. The `.erp_permissions.json` file should leave the repository
> (`dev-tools/permissions-sync/`, git-ignored).

---

## 13. Route Modules — Target

Existing ERP business modules stay; only their organisation changes. Each becomes an independent
feature under `src/features/`.

```mermaid
mindmap
  root((ERP Application))
    Authentication
      Login
      Signup
      Forgot Password
      Admin Approval
      Onboarding
    Workspace
      Dashboard
      Profile
      Channels
    Projects and Work
      Projects
      Tasks
      Teams
      Hiring
    People
      Employees
      Organization
      Departments
      Users
    Time and Attendance
      Check In
      Calendar
      Grievances
      Guest Pass
    Finance
      Payroll
      Benefits
      Finance
    Operations
      Inventory
      Resource Booking
      Settings
      Analytics
    Content
      Blogs
      Gallery
      Events
      Careers
      Rulebook
    Documents
      Templates
      Documents
      Approvals
```

> **Current state:** 30 page-level module directories under `src/pages`, lazily imported from one
> router file. The mindmap is the target grouping, not the current folder layout.

---

## 14. Feature Module Anatomy — Target (Projects)

How the existing Projects module should be organised (**target**):

```text
src/features/projects/
│
├── pages/
│   ├── ProjectsListPage.tsx
│   ├── ProjectDetailPage.tsx
│   ├── ProjectMonitoringDashboard.tsx
│   ├── ApprovalsPage.tsx
│   └── MyTimePage.tsx
│
├── components/
│   ├── ProjectCard.tsx
│   ├── ProjectTable.tsx
│   ├── ProjectProgress.tsx
│   ├── TaskDrawer.tsx
│   ├── StatusTag.tsx
│   └── ActivityTimeline.tsx
│
├── tabs/
│   ├── OverviewTab.tsx
│   ├── TasksTab.tsx
│   └── ActivityTab.tsx
│
├── modals/
│   ├── CreateProjectModal.tsx
│   ├── EditProjectModal.tsx
│   └── TaskModal.tsx
│
├── hooks/
│   ├── useProjects.ts
│   ├── useProjectDetails.ts
│   └── useProjectPermissions.ts
│
├── api/
│   └── projectApi.ts
│
├── services/
│   └── projectService.ts
│
├── domain/
│   └── projectProgress.ts
│
├── utils/
│   └── projectHelpers.ts
│
├── config/
│   └── projectConfig.ts
│
├── routes/
│   └── index.tsx
│
├── types/
│   └── project.types.ts
│
└── index.ts
```

Feature dependency flow:

```mermaid
flowchart TB
  routes["projects/routes"]
  pages["Project Pages"]
  components["Project Components"]
  hooks["Feature Hooks"]
  api["projectApi"]
  domain["Project Domain Rules"]
  services["Project Services"]
  shared["Shared Components"]

  routes --> pages
  pages --> components
  pages --> hooks
  components --> hooks
  hooks --> api
  hooks --> domain
  hooks --> services
  pages --> shared
  components --> shared
```

Rules:

- Project-only components stay inside Projects.
- Globally reusable UI components go into Shared.
- Business rules stay in the domain.
- RTK Query endpoints stay in the feature API module.
- Keep `projectService.ts` only if imperative operations genuinely need a service. Do not duplicate
  RTK Query requests there.
- Export only the public feature API from `index.ts`.

> **Current state:** exactly the split described in [§0](#0-reading-guide-current-vs-target).
> `src/components/projects` (25 files) is imported **only** by `pages/projects` — it is not shared
> UI today. Five files there have no importers at all (`CreateProjectForm`, `CreateTaskForm`,
> `TaskCard`, `DepartmentSummary`, `EmployeeWorkloadCard`) and the barrel `index.ts` is unused, so
> they are cleanup candidates, not migration targets.

---

## 15. State Ownership — Target

```mermaid
flowchart TB
  subgraph server["SERVER"]
    backend[("ERP Backend")]
  end

  subgraph client["REACT CLIENT"]
    subgraph global["GLOBAL STATE"]
      redux["Redux Toolkit<br/>Theme · Settings · UI"]
      auth["Auth State<br/>Session"]
      permissions["Permission State<br/>Roles · Scopes"]
    end

    subgraph serverstate["SERVER STATE"]
      rtq["RTK Query<br/>API Data · Cache · Tags"]
    end

    subgraph navigation["NAVIGATION STATE"]
      url["React Router<br/>URL · Search · Filters"]
    end

    subgraph local["LOCAL STATE"]
      component["Component State<br/>Forms · Modals · Tabs"]
    end

    subgraph persistence["PERSISTENCE"]
      ls[("localStorage / IndexedDB<br/>Preferences · Drafts")]
    end
  end

  backend <--> rtq
  backend <--> auth
  backend --> permissions

  redux --> component
  auth --> component
  permissions --> component
  rtq --> component
  url --> component

  component -.->|"User changes"| rtq
  component -.->|"Draft persistence"| ls
  redux -.->|"Preference persistence"| ls
```

| State | Single owner |
| --- | --- |
| API response data | RTK Query |
| Application settings | Redux |
| Authentication session | Auth state |
| Permissions | Permission state |
| Navigation | React Router |
| Forms and modals | Component state |
| Draft persistence | IndexedDB / localStorage |
| Theme preferences | Redux + persistence adapter |

Avoid putting API response data into regular Redux slices when RTK Query already manages it.

> **Current state:** server data is correctly owned by RTK Query; navigation by React Router; forms
> by component state. Two violations:
>
> 1. **Permissions have two owners** — `AuthContext` + `localStorage` mirrors vs `permissionSlice`.
> 2. **A secret is persisted with preferences** — `settingsSlice` writes `geminiApiKey` into the
>    persisted settings object in `localStorage`.

---

## 16. Architecture Enforcement and Quality — Target

```mermaid
flowchart TB
  code["Developer Changes"]
  lint["ESLint"]
  types["TypeScript"]
  tests["Automated Tests"]
  deps["Dependency Rules"]
  build["Vite Production Build"]
  audit["Architecture Validation"]

  code --> lint
  code --> types
  code --> tests
  code --> deps

  lint --> audit
  types --> audit
  tests --> audit
  deps --> audit

  audit --> build
  build --> deploy["Deployment Pipeline"]
```

Recommended additions:

- ESLint `no-restricted-imports` for architecture boundaries (partially present).
- TypeScript strict mode.
- Unit tests for domain rules.
- Integration tests for authentication and permissions.
- Component tests for reusable UI.
- Route access tests.
- API contract tests.
- Production build validation.
- Dependency-cycle detection.

> **Current state:**
>
> | Gate | Status |
> | --- | --- |
> | `tsc -b --force` | 0 errors (verified) |
> | ESLint boundaries | Enforced for domain/shared/components/store+services/features/app + feature public API; **0 violations** |
> | Unit tests | 27/27 `node:test` cases (permissions, section access, project progress) |
> | Production build | Passes (verified after the boundary changes) |
> | Lint backlog | 400 errors / 20 warnings (mostly `no-explicit-any`), being worked down |
> | Cycle detection | `npm run check:cycles` — 900 modules scanned, 0 cycles; not yet wired into CI |
> | Auth/permission integration tests | Not present |
> | Route access tests | Not present |

---

## 17. Architecture Principles — Target

| Principle | Rule |
| --- | --- |
| Feature independence | Each feature owns its implementation |
| Domain independence | Business rules don't depend on UI frameworks |
| Shared independence | Shared doesn't depend on business features |
| API ownership | Each feature owns its API endpoints |
| State ownership | Every state category has one owner |
| Security | Backend independently enforces authorization |
| Authentication | Session handling is centralized |
| Routing | Feature routes are lazy-loaded |
| Reusability | Shared components are generic |
| Synchronization | Cross-tab messages invalidate cached state |
| Error handling | Root and feature-level boundaries |
| Testing | Architecture rules are automated |

---

## 18. Migration Plan

Do not rewrite the frontend. Migrate incrementally.

| Phase | Changes | Priority | Current status |
| --- | --- | --- | --- |
| 1 | Secure authentication and Gemini integration | Critical | **Not started.** Bearer token in `localStorage`; Gemini called from the browser with a persisted key |
| 2 | Fix Domain and Shared dependency violations | Critical | **Done for the rule set:** `domain → shared/types` allowed, every other shared import forbidden; `shared → domain/features/app` forbidden |
| 3 | Define Redux, Context and permission ownership | High | **Not started.** Permission state is duplicated |
| 4 | Fix API modules and reauthentication flow | High | `baseQueryWithReauth` exists; error/retry/cancellation policy missing |
| 5 | Improve route guards and permission synchronization | High | Guards exist; server-authoritative permissions and invalidation contract missing |
| 6 | Introduce feature-based folder structure | Medium | **Structurally done:** 11 feature slices migrated (`analytics`, `attendance`, `auth`, `documents`, `employees`, `finance`, `hiring`, `inventory`, `operations`, `permissions`, `projects`), each with a public `index.ts`; `src/pages/` and `src/components/` removed. Remaining: `src/hooks/*` shims, `domain/`, `services/` |
| 7 | Migrate Projects, Payroll, Employees | Medium | **Done:** Projects, Payroll (inside `finance`), and Employees are under `features/` with public APIs and no cross-feature internals |
| 8 | Add ESLint architecture enforcement | High | **Done:** features/app blocks, public feature API, `check:cycles`; CI wiring outstanding |
| 9 | Add architecture and integration tests | High | 27 domain tests exist; auth/permission/route tests missing |
| 10 | Update documentation and diagrams | Medium | This document |

**Suggested first three actions**

1. **Remove secrets from the browser.** Serve Gemini through a backend endpoint; delete
   `VITE_GEMINI_API_KEY` from client usage and stop persisting `geminiApiKey` in settings.
2. **Pick a permission owner.** Keep `/feature-permissions/my` as the source, store the snapshot in
   `permissionSlice`, make `AuthContext` consume it, and demote `localStorage` to cache.
3. **Make the guard chain server-aligned.** Section visibility must come from the backend snapshot;
   `BroadcastChannel` becomes invalidation only. Then split `pages/index.tsx` route policy into
   `app/router` + per-feature routes.

**Definition of done per phase**

| Phase | Done when |
| --- | --- |
| 1 | No AI key or bearer token readable by page scripts; backend enforces auth |
| 2 | ESLint passes with the final domain/shared rule set |
| 3 | One documented owner for permissions and session |
| 4 | One error shape, one reauth path, cancellation and retry documented |
| 5 | Guard decisions traceable to backend data; invalidation tested across tabs |
| 6 | At least one feature fully migrated with a public `index.ts` |
| 7 | Projects, Payroll, Employees live under `features/` with no cross-feature internals |
| 8 | Boundary rules cover `features/**` and `app/**`; CI wiring added |
| 9 | Auth, permission and route-access tests run in CI |
| 10 | Architecture, diagrams and onboarding docs match the code |

---

## Appendix A — Evidence Map

| Claim | Evidence |
| --- | --- |
| Bearer token from `localStorage` | `src/store/api/apiSlice.ts` → `prepareHeaders`, `localStorage.getItem('token')` |
| Gemini called from the browser | `src/services/geminiService.ts` → `generativelanguage.googleapis.com` `fetch` |
| AI key persisted client-side | `src/store/slices/settingsSlice.ts` → `geminiApiKey` + persisted state; `GeminiAiDrawer.tsx` → `setGeminiApiKey` |
| Permission mirrors in `localStorage` | `src/context/AuthContext.tsx` → `erp_permissions`, `erp_roles_list`, `erp_team_scopes`, `erp_is_superadmin` |
| Section config from `localStorage` | `src/infrastructure/permissions/permissionStorage.ts`, `src/hooks/useSectionAccess.ts` |
| Sidebar page filtering | `src/components/layout/sidebar/Sidebar.tsx` → `canAccessPage` |
| 28 lazy modules, 32 routes | `src/pages/index.tsx` (`lazy(`, `<Route`) |
| Monolithic `allowedMap` gating | `src/pages/index.tsx` → `useSectionAccess`, `allowedMap[...]` |
| ErrorBoundary inside App | `src/App.tsx` → `<ErrorBoundary>` wraps `<Suspense>`/`<Routes>` |
| Dev permission cache committed | `.erp_permissions.json` tracked in `HEAD`; `vite.config.ts` → `permissionsSyncPlugin` |
| Two broadcast channels | `permissionStorage.ts` → `erp_permissions_channel`; `syncService.ts` → `aether_erp_events` |
| Projects split | `pages/projects` 49 files, `components/projects` 25, `domain/projects` 1, `projectApiSlice.ts`, `projectService.ts`, `features/documents` 2 |
| Projects widgets feature-local | 0 imports of `@/components/projects` outside `pages/projects` |
| Dead/unrouted modules | `pages/stats` (0 importers); `components/projects` barrel + 5 components (0 importers) |
| Domain tests | `tests/permissions.test.mjs`, `tests/sectionAccess.test.mjs`, `tests/projectProgress.test.mjs` — 27 passing |
| Boundary rules | `eslint.config.js` — `boundaries()` + `featurePublicApiPattern` for domain/shared/components/store+services/features/app |
| Feature public API | `src/features/documents/index.ts`; the 3 page files now import `@/features/documents` |
| Cycle detection | `scripts/check-cycles.mjs` → `npm run check:cycles` (900 modules scanned, 0 cycles) |

## Appendix B — Decisions Required

These are **not** implementation details; they change the target design and need an owner decision.

1. **Session strategy.** Does the backend support HttpOnly cookie sessions + CSRF? If yes, migrate
   off bearer tokens. If no, define token lifetime, refresh and rotation explicitly — and keep the
   documented risk.
2. **AI proxy.** Which backend endpoint will wrap Gemini? Agree on request/response shape, streaming
   (SSE?) and rate limiting. Until then, the browser key path must not be described as secure.
3. **Permission snapshot contract.** Which payload is authoritative — `/feature-permissions/my`
   (user permissions), plus what for roles and section visibility? Roles and section config currently
   live only in `localStorage`.
4. **Permission state owner.** Redux `permissionSlice` or `AuthContext`? Recommended: Redux for the
   snapshot, Context only for session lifecycle.
5. **`dev-tools/permissions-sync`.** Move the Vite plugin out of `vite.config.ts` and git-ignore
   `.erp_permissions.json`? The file is committed today.
6. **Cross-feature contract.** Will features communicate only through public `index.ts` exports, or
   is an event bus acceptable? This determines the ESLint exception list.
7. **Dead code policy.** Confirm deletion of `pages/stats` and the 5 unused `components/projects`
   files + barrel before migration work starts.
