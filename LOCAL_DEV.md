# Local Development Guide

## Prerequisites

- Docker Desktop running
- JDK 25
- Node.js 22+ with Yarn
- A Supabase project (for auth — even locally, JWTs are issued by Supabase)

## Starting the stack

```bash
# 1. Start Postgres + Redis
docker compose up -d

# 2. Backend (port 8080)
cd backend
SUPABASE_URL=https://your-project.supabase.co ./gradlew bootRun

# 3. Frontend (port 5173)
cd frontend
yarn dev
```

Required backend environment variables:

| Variable | Description |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL (e.g. `https://abcxyz.supabase.co`) |
| `SUPABASE_ANON_KEY` | Supabase anon/public key |
| `CASHLOCK_ENCRYPTION_KEYSET` | Field-encryption key. Generate with `./gradlew -q generateEncryptionKeyset`. The backend won't start without it |

Put these in `backend/.env` (gitignored, loaded by `bootRun`); `backend/.env.example` is a template.

Without `SUPABASE_URL`, the JWT filter cannot load the public key and all authenticated requests will return 403.

### Database roles

The backend connects as `cashlock_app` (data access only) and runs Flyway as `cashlockuser` (schema owner). A fresh volume creates `cashlock_app` via `docker/init/02_app_role.sql`. On an existing volume, run it once:

```bash
docker compose exec -T postgres psql -U cashlockuser -d cashlock < docker/init/02_app_role.sql
```

See [SECURITY.md](SECURITY.md) for the full security model.

## Seeding your local user

The local Postgres has a stub `auth.users` table (`docker/init/01_auth_stub.sql`) so Flyway migrations run, but it starts empty. When you sign in via Supabase, your user exists in Supabase's cloud — not locally. The FK constraint on `cards.user_id`, `transactions.user_id`, etc. will reject any insert until your user row exists locally.

**One-time setup after `docker compose up`:**

1. Sign in to the web app so you have a valid session.
2. Find your Supabase user ID — visible in the Supabase dashboard under Authentication → Users, or decode your JWT at jwt.io (the `sub` claim).
3. Insert yourself into the local auth stub (the `on_auth_user_created` trigger syncs it to `public.users` automatically):

**macOS / Linux:**
```bash
docker compose exec postgres psql -U cashlockuser -d cashlock -c \
  "INSERT INTO auth.users (id, email) VALUES ('<your-user-id>', '<your@email.com>') ON CONFLICT (id) DO NOTHING;"
```

**Windows (PowerShell):**
```powershell
docker compose exec postgres psql -U cashlockuser -d cashlock -c "INSERT INTO auth.users (id, email) VALUES ('<your-user-id>', '<your@email.com>') ON CONFLICT (id) DO NOTHING;"
```

Verify it worked:
```bash
docker compose exec postgres psql -U cashlockuser -d cashlock -c "SELECT * FROM users;"
```

You should see one row with your ID and email. You only need to do this again if you run `docker compose down -v` (which deletes the volume).

## Notes

- Flyway migrations run automatically on backend startup.
- Never edit a committed migration (`V1__`, `V2__`, etc.) — add a new `Vn__` file instead.
- The `auth` schema (`docker/init/`) is a local stub only. On Supabase (live), it exists natively and the init script is not used.
