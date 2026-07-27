# GNOC Vision Plus — Back-office

Admin console for the GNOC Vision Plus NOC supervision platform: user/role/permission
administration, team management, security history, global configuration, and an audit
dashboard. Built with Angular 21 (standalone components, signals, lazy-loaded routes) and
Angular Material.

This app is one of three sibling projects sharing
`GNOC_VISION_PLUS_CONTRACT.md` as their binding contract:

- `gnoc-vision-plus-backend` — NestJS API
- `gnoc-vision-plus-back-office` — this project
- `gnoc-vision-plus` — the end-user Angular app

## Running it

### Option A — Docker

```bash
docker build -t gnoc-vision-plus-back-office .
docker run -p 4300:80 gnoc-vision-plus-back-office
```

`Dockerfile` is a multi-stage build: `npm ci` + `ng build` in a Node builder stage, then the
static `dist/gnoc-vision-plus-back-office/browser` output is served by nginx (`nginx.conf` —
SPA history-mode fallback to `index.html`, gzip, a few defense-in-depth headers). No Node
runtime in the final image. See the root-level `docker-compose.yml` (one level up, alongside
the backend and the other frontend) to run the whole stack together.

### Option B — local Node

```bash
npm install
ng serve
```

Open `http://localhost:4200`. The app expects the backend at the `apiBaseUrl` configured in
`src/environments/environment.development.ts` (dev) / `environment.ts` (prod build), currently
`http://localhost:3000/api/v1` for both, with `envLabel` `DEV` / `PROD` shown as the header
badge. The backend does not need to be running to build or serve the shell — API calls will
simply fail until it is.

Production build:

```bash
ng build
```

Output goes to `dist/gnoc-vision-plus-back-office/browser`.

### Tests

```bash
ng test
```

Runs via Angular's Vitest-based unit-test builder (`@angular/build:unit-test`). Coverage
focuses on the two pieces that had real bugs found during review, as regression protection:
`core/permissions/permission.service.spec.ts` (the permissions endpoint and fail-closed
behavior) and `core/auth/auth.interceptor.spec.ts` (concurrent-401 refresh deduplication, and
specifically that a *failed* shared refresh releases every waiting request instead of hanging
them forever).

## Architecture

- `src/app/core/models` — TypeScript enums/interfaces mirroring contract §2/§4 verbatim
  (`AppRole`, `TeamStatus`, `ServiceDomain`, `ExecutionType/Status/Trigger`, `UserStatus`,
  `NotificationLevel`, `AuditEventType`, `User`, `Team`, `Permission`, `RolePermission`,
  `Execution`, `Notification`, `AuditLog`, `GlobalConfig`).
- `src/app/core/auth` — `AuthService` (signal-based session, login/refresh/logout/change-password).
  The access token lives in memory only (not persisted); the refresh token is never held
  client-side at all — the backend sets it as an httpOnly, `SameSite=Lax` cookie
  (`refresh_token`, scoped to `/api/v1/auth`), so an XSS reading `localStorage` can't
  exfiltrate it. Only the cached `currentUser` (identity, not a credential) survives a reload,
  purely so the shell has something to render immediately. `authGuard`, `mustChangePasswordGuard`,
  `authInterceptor` (attaches the bearer token, sets `withCredentials: true` on every request so
  the cookie actually flows, and de-duplicates concurrent refresh attempts on 401 — see
  `auth.interceptor.spec.ts`), `passwordPolicyValidator`.
- `src/app/core/permissions` — `PermissionService` (loads the effective permission-key set on
  login via `GET /auth/me`), `permissionsLoadedGuard` (ensures permissions are loaded — or
  re-loaded after a hard reload, since the in-memory signal doesn't survive one — before any
  child route's own `permissionGuard` evaluates), `*appHasPermission` structural directive,
  `permissionGuard(key)` route guard factory.
- `src/app/core/layout` — `Shell` (header + sidenav), declarative `MENU_ITEMS` config filtered
  per-user by `PermissionService`, `NotificationBellService`.
- `src/app/core/services` — typed HTTP clients per backend resource (`users`, `teams`,
  `roles-permissions`, `audit`, `executions`, `notifications-admin`, `global-config`).
- `src/app/features/*` — one lazy-loaded route tree per module (see table below).

## Routes and required permission

| Route | Feature | Guard permission |
|---|---|---|
| `/login` | Login | — |
| `/change-password` | Forced/voluntary password change | `authGuard` only |
| `/users`, `/users/new` | User list, create | `user.manage` (create form additionally needs `user.create`) |
| `/roles` | Role overview | `role.manage` |
| `/permissions` | Role × Permission matrix | `permission.manage` |
| `/teams`, `/teams/:id` | Team CRUD + member assignment | `team.view` |
| `/history/{login,executions,notifications,admin-changes}` | Audit/history hub tabs | `history.login.view` |
| `/global-config` | Alert thresholds, HC frequency, retention, password policy, timezone | `config.global.update` |
| `/audit-dashboard` | Suspicious logins, inactive accounts, recent critical actions | `audit.dashboard.view` |
| `/forbidden` | Shown when a permission check fails | — |

Unauthenticated users are redirected to `/login`. Authenticated users whose `mustChangePassword`
flag is `true` are forced to `/change-password` until resolved (front-end guard only — the
contract requires the backend to also reject other endpoints while the flag is set).

Every guarded route also relies on the backend re-checking the same permission server-side
(`JwtAuthGuard` + `PermissionsGuard`); nothing here is a substitute for that.

## Endpoint reality check (updated after integration testing against the live backend)

This app and the backend were originally built in parallel against a shared contract that left
several endpoint paths unpinned; each side guessed independently and the guesses didn't always
match. The mismatches below were found by running both together and have since been fixed here
— documented so the history isn't lost, not because they're still open:

- **Permissions**: loaded from `GET /auth/me` (`{ ...user, permissions: string[] }`), not a
  dedicated `/permissions/effective` route (doesn't exist on the backend).
- **Role × Permission matrix**: `GET /roles/permissions/matrix` (full matrix with the
  `Permission` relation, narrowed down client-side), `POST /roles/:role/permissions`
  (grant/update scope — the backend upserts), `DELETE /roles/:role/permissions/:key` (revoke).
  Not a generic `PATCH /role-permissions`.
- **Notification mark read/unread**: `PATCH /notifications/:id/read` / `/unread`, not a generic
  `PATCH /notifications/:id` with a body.
- **Global config**: `GET /config` returns the full key/value list (an array, not one object);
  `PUT /config/:key` updates one entry at a time. The admin form fans out into 5 parallel
  `PUT` calls on save (`alertThresholds`, `hcAutoFrequencyMinutes`, `logRetentionDays`,
  `passwordPolicy`, `timezone`).
- **Teams**: `GET /teams` returns a plain array (not paginated — it's a small, bounded
  reference list). Team members come nested in `GET /teams/:id`, not a separate
  `/teams/:id/members` route (which doesn't exist); `GET /users?teamId=...` was tried first but
  that endpoint requires the ADMIN-only `user.manage` permission, which back-office admins do
  hold, so it happens to still work for this app's audience — kept as the members source since
  it's already fetched for the users list.
- **Audit log date filters**: the backend's `AuditLogQueryDto` uses `from`/`to`, not
  `dateFrom`/`dateTo` — the global `ValidationPipe({ forbidNonWhitelisted: true })` rejects the
  whole request (400) if an unrecognized param is sent, so this wasn't a silently-ignored
  mismatch, it was a broken filter.
- **CSV export for audit logs and executions**: no such endpoint exists on the backend (only
  `reports` has one). The export buttons on the history screens are wired to show "not
  available yet" rather than call a route that would 404.

`team.view`, `team.manage`, and `audit.dashboard.view` remain this app's own permission keys
(the contract states the permission catalogue is fully DB-administered and doesn't enumerate
every key by name) — seeded in the backend's `src/database/seed.ts`.
