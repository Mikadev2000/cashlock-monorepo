# CLAUDE.md

## Project

Cashlock — full-stack expense tracking app. Android companion syncs transactions to a web dashboard backed by cloud infrastructure. Portfolio/CV project.

## Stack

- **Frontend:** React 19, TypeScript, Vite, TanStack Query v5, React Router v7, Base UI (headless primitives), custom SCSS + BEM + CSS design tokens (`--cl-*`), Recharts
- **Backend:** Spring Boot 3, Kotlin, Spring Data JPA, Flyway, Spring Security
- **Auth:** Supabase Auth (JWT) — shared across Android, web, and backend. Backend validates Supabase JWTs via Spring Security filter.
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
npm run dev          # Vite dev server (port 5173)
npm run build        # Production build → dist/
npm test             # Vitest
npm run lint         # ESLint
```

### Backend (`cd backend`)
```
./gradlew bootRun    # Spring Boot dev server (port 8080)
./gradlew test       # JUnit 5 + Testcontainers
./gradlew build      # Build jar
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
SUPABASE_URL          # https://your-project.supabase.co
SUPABASE_JWT_SECRET   # Supabase JWT secret (for token validation in Spring Security)
SUPABASE_ANON_KEY     # Supabase anonymous/public key
REDIS_HOST            # localhost | your-instance.upstash.io
REDIS_PORT            # 6379 | 6380 (Upstash TLS)
REDIS_PASSWORD        # empty locally, set for Upstash
```

## Conventions

- API routes prefixed `/api/v1/`
- Flyway migrations: `V1__description.sql`, `V2__description.sql` — never edit a committed migration
- Kotlin backend follows Controller → Service → Repository pattern
- Frontend API layer: Axios client in `src/api/client.ts`, TanStack Query hooks in `src/api/`
- UI components live in `src/components/ui/` — custom-built on `@base-ui/react` headless primitives, styled with SCSS using BEM naming and `--cl-*` design tokens (not shadcn/Tailwind)
- Design tokens defined in `src/main.scss` (light) and `src/main-dark.scss` (dark, applied via `[data-mode="dark"]` on `<html>`); theme toggled via `ThemeContext`
- JWT stored in httpOnly cookies, not localStorage
- Auth handled by Supabase — backend validates Supabase-issued JWTs (not self-managed tokens)
- Android app uses Supabase Kotlin SDK for auth (shared user pool with web)
- All transactions carry a `client_uuid` (UUID) for idempotent sync from Android
- Async side effects (audit log, exports) use Spring `ApplicationEventPublisher` + `@Async` listeners
- Audit log is also populated by a Postgres trigger on `transactions` (`V2__audit_trigger.sql`)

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

## Testing

- Backend: JUnit 5 + MockK (unit), Testcontainers (integration)
- Frontend: Vitest + React Testing Library (components), MSW (API mocking), Playwright (E2E)