# CLAUDE.md

## Project

Cashlock — full-stack expense tracking app. Android companion syncs transactions to a web dashboard backed by cloud infrastructure. Portfolio/CV project.

## Stack

- **Frontend:** React 19, TypeScript, Vite, TanStack Query v5, React Router v7, shadcn/ui, Tailwind CSS, Recharts
- **Backend:** Spring Boot 3, Kotlin, Spring Security (JWT), Spring Data JPA, Flyway, Spring Kafka
- **Data:** PostgreSQL 16, Redis 7, Apache Kafka (KRaft mode)
- **Infra:** Docker Compose (local), AWS (RDS, ElastiCache, MSK, ECS Fargate, S3, CloudFront), Terraform
- **CI/CD:** GitHub Actions, ECR

## Repo Structure

```
cashlock/
├── frontend/          # React + Vite SPA
├── backend/           # Spring Boot API (Kotlin, Gradle)
├── infrastructure/    # Terraform modules + environments
├── docker-compose.yml # Local dev: Postgres, Redis, Kafka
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
docker compose up -d       # Start Postgres, Redis, Kafka
docker compose ps          # Check health
docker compose logs -f     # Tail all logs
docker compose down        # Stop (keeps data)
docker compose down -v     # Stop + delete volumes
```

### Terraform (`cd infrastructure`)
```
terraform init
terraform plan -var-file=environments/dev.tfvars
terraform apply -var-file=environments/dev.tfvars
```

## Conventions

- API routes prefixed `/api/v1/`
- Flyway migrations: `V1__description.sql`, `V2__description.sql` — never edit a committed migration
- Kotlin backend follows Controller → Service → Repository pattern
- Frontend API layer: Axios client in `src/api/client.ts`, TanStack Query hooks in `src/api/`
- JWT stored in httpOnly cookies, not localStorage
- Kafka topic naming: `transaction-events`, `export-requests`
- All transactions carry a `client_uuid` (UUID) for idempotent sync from Android

## Key Ports

| Service    | Port  |
|------------|-------|
| Frontend   | 5173  |
| Backend    | 8080  |
| PostgreSQL | 5432  |
| Redis      | 6379  |
| Kafka      | 29092 |

## Database

PostgreSQL with Flyway. Core tables: `users`, `transactions`, `categories`, `cards`, `budgets`, `audit_log`. Key indexes on `transactions(user_id, date DESC)` and `transactions(client_uuid) UNIQUE`.

## Testing

- Backend: JUnit 5 + MockK (unit), Testcontainers (integration)
- Frontend: Vitest + React Testing Library (components), MSW (API mocking), Playwright (E2E)