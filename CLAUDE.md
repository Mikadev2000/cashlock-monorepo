# CLAUDE.md

## Project

Cashlock — full-stack expense tracking web app backed by cloud infrastructure. Portfolio/CV project.

## Stack

- **Frontend:** React 19, TypeScript, Vite, TanStack Query v5, React Router v7, Base UI (headless primitives), custom SCSS + BEM + CSS design tokens (`--cl-*`), AG Charts, AG Grid
- **Backend:** Spring Boot 4, Kotlin (JDK 25), Spring Data JPA, Flyway, Spring Security
- **Auth:** Supabase Auth (JWT) — shared by the web client and backend. Backend validates Supabase JWTs via Spring Security filter.
- **Data:** PostgreSQL 16 (via Supabase), Redis 7
- **Events / Async:** Postgres triggers (audit log), Supabase Realtime (dashboard push), Spring `@Async` + `ApplicationEventPublisher` (exports and side effects)
- **Infra (local):** Docker Compose (Postgres, Redis)
- **Infra (live demo):** Supabase (Postgres + Auth + Realtime, free), Upstash (Redis, free), Render (backend, free), Vercel (frontend, free)
- **CI/CD:** GitHub Actions

## Repo Structure

```
cashlock/
├── frontend/          # React + Vite SPA
├── backend/           # Spring Boot API (Kotlin, Gradle)
├── docker-compose.yml # Local dev: Postgres, Redis
└── .github/workflows/ # CI/CD pipelines
```

Not using a monorepo tool — plain Git repo with separate directories.

## Commands

### Frontend (`cd frontend`)
```
yarn dev          # Vite dev server (port 5173)
yarn build        # Production build → dist/
yarn test             # Vitest
yarn lint         # ESLint
```

### Backend (`cd backend`)
```
./gradlew bootRun    # Spring Boot dev server (port 8080)
./gradlew test       # JUnit 5 + Testcontainers
./gradlew build      # Build jar
./gradlew dependencies --write-locks  # After changing dependencies: refresh gradle.lockfile + buildscript-gradle.lockfile and commit them
```

### Docker
```
docker compose up -d       # Start Postgres + Redis
docker compose ps          # Check health
docker compose logs -f     # Tail all logs
docker compose down        # Stop (keeps data)
docker compose down -v     # Stop + delete volumes
```

## Deployment

Two tiers — same application code, different connection strings via environment variables.

| Environment | Postgres + Auth | Redis | Events / Async | Backend | Frontend |
|-------------|-----------------|-------|----------------|---------|----------|
| **Local** | Docker Postgres (5432) + Supabase Auth | Docker (6379) | Postgres triggers + Spring @Async | gradlew bootRun (8080) | Vite dev (5173) |
| **Live demo** | Supabase (free: Postgres + Auth + Realtime) | Upstash (free) | Postgres triggers + Supabase Realtime + Spring @Async | Render (free) | Vercel (free) |

### Environment Variables

Backend reads these from `application.yml` with env var overrides:

```
DATABASE_URL          # jdbc:postgresql://host:5432/cashlock
DATABASE_USER         # runtime role: cashlock_app (data access only, no DDL)
DATABASE_PASSWORD     # localdev_app locally
DATABASE_SSLMODE      # prefer locally | require (or verify-full) when deployed
FLYWAY_USER           # schema owner for migrations: cashlockuser | postgres.<ref>
FLYWAY_PASSWORD
CASHLOCK_ENCRYPTION_KEYSET  # Tink AES-256-GCM keyset JSON (required; ./gradlew -q generateEncryptionKeyset)
SUPABASE_URL          # https://your-project.supabase.co (JWKS public key, issuer check)
SUPABASE_ANON_KEY     # Supabase anonymous/public key
REDIS_HOST            # localhost | your-instance.upstash.io
REDIS_PORT            # 6379 | 6380 (Upstash TLS)
REDIS_PASSWORD        # empty locally, set for Upstash
ZAI_API_KEY           # Z.AI key for Ask AI (backend only, never VITE_*); blank → /api/v1/ai answers 503
ZAI_REASONING_EFFORT  # low | high | max (default high)
ZAI_GLOBAL_REQUESTS_PER_DAY  # Z.AI calls per UTC day across all users (default 500)
```

## Conventions

- API routes prefixed `/api/v1/`
- Flyway migrations: `V1__description.sql`, `V2__description.sql` — never edit a committed migration
- Kotlin backend follows Controller → Service → Repository pattern
- Frontend API layer: Axios client in `src/api/client.ts`, TanStack Query hooks in `src/api/`
- UI components live in `src/components/ui/` — custom-built on `@base-ui/react` headless primitives, styled with SCSS using BEM naming and `--cl-*` design tokens (not shadcn/Tailwind)
- Frontend folders: a page or component with more than one file gets its own folder (`X/X.tsx`, `X/X.scss`, plus its tests and helpers), and its sub-components go in `X/components/`, at every level. A component that is a single `.tsx` file needs no folder. Components with one user live with that user; only shared ones go in `src/components/`. Shared hooks go in `src/hooks/`
- Frontend imports: `./` for the same folder or below, `@/` for everything else. No barrel (`index.ts`) files
- Design tokens defined in `src/main.scss` (light) and `src/main-dark.scss` (dark, applied via `[data-mode="dark"]` on `<html>`); theme toggled via `ThemeContext`
- Web client: supabase-js holds the session; `src/api/client.ts` sends the access token as `Authorization: Bearer`
- Auth handled by Supabase — backend verifies Supabase-issued JWTs (ES256 via JWKS, issuer + audience checked), not self-managed tokens
- User ID comes only from the JWT `sub`. Any ID in a request body (accountId, categoryId, …) must be checked with `OwnershipGuard` before use, and a foreign ID returns 404
- Sensitive free-text/location columns are encrypted with a per-column JPA converter (`crypto/EncryptedConverters.kt`). To add one: register it in `EncryptedColumn`, add a converter, annotate with `@Convert`, and make the column `TEXT`. Don't encrypt columns used in SQL filters, joins or aggregates. See `SECURITY.md`
- All transactions carry a `client_uuid` (UUID) for idempotent creates
- Async side effects (exports, notifications) use Spring `ApplicationEventPublisher` + `@Async` listeners. Never log amounts or descriptions
- Ask AI (`/api/v1/ai/chat`, SSE): the browser never calls Z.AI directly. Only aggregates (from `AiContextBuilder` and the `sum_spending` tool, which searches notes on the server) go to the model, never descriptions, locations or IDs. Never log prompts or replies. See `SECURITY.md` §8
- Audit log is populated only by the Postgres trigger on `transactions` (latest version in `V17__field_encryption_prep.sql`). It leaves out `description` and is append-only for the backend role

## Key Ports (Local Dev)

| Service    | Port  |
|------------|-------|
| Frontend   | 5173  |
| Backend    | 8080  |
| PostgreSQL | 5432  |
| Redis      | 6379  |

## Database

PostgreSQL via Supabase (live) or Docker (local), with Flyway managing migrations. Core tables: `users` (managed by Supabase Auth), `transactions`, `categories`, `cards`, `budgets`, `audit_log`. Key indexes on `transactions(user_id, date DESC)` and `transactions(client_uuid) UNIQUE`. The `users` table references Supabase's `auth.users` table via foreign key. Postgres trigger on `transactions` auto-populates `audit_log`. Supabase Realtime enabled on `transactions` for live dashboard updates.

All application tables live in the `app` schema (not `public`). This keeps them hidden from Supabase's Data API (PostgREST), which only exposes `public` by default. New Flyway migrations must create tables in `app`, and all JPA entities must include `schema = "app"` in their `@Table` annotation. The `flyway_schema_history` table stays in `public` — do not move it.

The backend connects as `cashlock_app` (DML only); Flyway runs as the owner. RLS is enabled on every `app` table (`V18__least_privilege_and_rls.sql`), so **every new table must** `ENABLE ROW LEVEL SECURITY` and add a `backend_all` policy `FOR ALL TO cashlock_app USING (true) WITH CHECK (true)`, or the backend will see zero rows. Grants come from default privileges.

## Testing

- Backend: JUnit 5 + MockK (unit), Testcontainers (integration)
- Frontend: Vitest + React Testing Library (components)