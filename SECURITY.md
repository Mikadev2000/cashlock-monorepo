# Security

Cashlock stores personal financial data, so its protection is layered. No single control is expected to hold on its own. This document describes what each layer protects against, and also what it doesn't.

## Threat model

| Threat | Main controls |
|---|---|
| A user reads or changes another user's data through the API | JWT verification; every query scoped to the token's `sub`; ownership checks on every ID in a request body |
| A database dump, backup or replica leaks | Field-level encryption of free-text and location data; key held outside the database |
| The Supabase anon key (public by design) is used to query tables directly | Tables live in a private `app` schema; API roles have no grants on it; RLS is deny-by-default |
| The backend's DB credentials leak | Runtime role `cashlock_app` can't change schema, bypass RLS, or rewrite the audit log |
| Traffic is intercepted | HTTPS to Vercel and Render; TLS to Postgres (`sslmode`) and Upstash Redis |
| Physical theft of the provider's storage | Supabase disk encryption (AES-256, provider-managed) |

Out of scope: a fully compromised backend host. It holds both the DB credentials and the encryption key, so it can read everything the app can.

## 1. Encryption in transit and at rest

- **Browser and Android → backend:** HTTPS only (Vercel and Render terminate TLS).
- **Backend → Postgres:** `sslmode` comes from `DATABASE_SSLMODE`. Use `require` or stronger in every deployed environment, and `verify-full` with Supabase's CA certificate where possible. Locally it defaults to `prefer`.
- **Backend → Redis:** TLS via `REDIS_SSL=true` (Upstash).
- **Postgres at rest:** Supabase encrypts storage with AES-256. That protects disks and backups at the infrastructure level. It does **not** protect against anyone who can run SQL, which is why the layers below exist.

## 2. Field-level encryption

Some columns are encrypted by the backend before they reach Postgres. Anyone reading the database directly (a dump, a leaked backup, a SQL session) sees only ciphertext.

| Column | Why it's encrypted |
|---|---|
| `transactions.description` | Free text. Users write names, references and notes here |
| `locations.address` | Personal address data |
| `locations.latitude`, `locations.longitude` | Precise location history |

### What isn't encrypted, and why

- **Amounts, dates, types and foreign keys.** Analytics, budgets and forecasts use them in SQL `SUM`/`GROUP BY` and range queries. Encrypting them would mean loading every row into the application to aggregate it. That is slower, more memory-hungry, and hard to justify given how well the row-level access controls protect them.
- **Names of categories, brands, cards and locations.** Transactions sync from Android by name (`categoryName`, `locationName`, …), and the backend resolves them with an equality lookup. Randomised encryption makes equality lookups impossible. A keyed blind index (HMAC) would allow it, and is listed under future work.
- **Card data.** Only the last four digits are stored. Full card numbers, expiry dates and CVVs are never collected.

### How it works

- **Algorithm:** AES-256-GCM through [Google Tink](https://developers.google.com/tink). Tink was chosen over hand-written JCA code because it handles nonces, key IDs and keyset rotation for us.
- **Stored format:** `enc1:<base64>`. The Tink ciphertext includes the key ID, a random 96-bit nonce and the authentication tag. Encrypting the same value twice gives different ciphertexts.
- **Associated data:** each ciphertext is bound to its column name (e.g. `transactions.description`). A value copied into another column, or tampered with, fails to decrypt rather than being accepted.
- **Transparent to the code:** JPA `AttributeConverter`s in `backend/src/main/kotlin/com/cashlock/api/crypto/` encrypt on write and decrypt on read. Services, DTOs and the API contract don't change.
- **Migration of existing data:** `EncryptionBackfillRunner` encrypts any value without the `enc1:` prefix on startup. It is idempotent.
- **Fail closed:** the backend refuses to start without a key. It never falls back to writing plaintext.

**Trade-off.** The associated data is the column, not the row owner. Binding ciphertext to `user_id` too would stop a row's value being moved to another user's row. That would need encryption in the service layer rather than a converter, and is listed under future work.

### Key management

- **Where the key lives:** the keyset is supplied as `CASHLOCK_ENCRYPTION_KEYSET`, through an untracked `backend/.env` locally and Render's secret environment in production. It is never stored in the database or in git.
- **Generating a key:** `./gradlew -q generateEncryptionKeyset`
- **Back the production keyset up.** Losing it makes the encrypted fields unrecoverable.
- **Rotation:**
  1. Add a new key to the keyset and make it primary (Tink keysets hold several keys).
  2. Deploy. New writes use the new key, and old ciphertext stays readable through its key ID.
  3. Optionally re-encrypt old rows, then disable the old key.
- **Upgrade path:** on a platform with a KMS (GCP KMS, AWS KMS), store the keyset wrapped by a KMS key (`KmsEnvelopeAead` / encrypted keyset). Then the environment holds only a reference, not raw key material. Render's free tier has no KMS, so this project uses an environment secret.

## 3. Authentication and authorization

- **Identity:** Supabase Auth issues the JWTs for web and Android.
- **Verifying a token** (`SupabaseJwtFilter`): the backend checks
  - the ES256 signature, against the project's JWKS public key;
  - the expiry;
  - the issuer (`<SUPABASE_URL>/auth/v1`);
  - the audience (`authenticated`).
- **The client sends the access token** as an `Authorization: Bearer` header over HTTPS. supabase-js keeps the session in `localStorage` (its default). Access tokens are short-lived and refresh tokens rotate, but any XSS could read them. Moving to cookie-based sessions (`@supabase/ssr` with a backend-for-frontend) is listed under future work.
- **Per-user isolation:** the user ID comes only from the token's `sub` claim, never from the request. Every repository query is scoped by it, and updates and deletes check the row's owner.
- **Referenced IDs** (`OwnershipGuard`): IDs in a request body, such as an `accountId` on a transaction or card, or a `categoryId` on a budget, brand or subcategory, are checked against the caller before use. A foreign or missing ID returns the same 404, so the response doesn't reveal that the record exists.

## 4. Database least privilege and RLS

| Role | Used by | Can |
|---|---|---|
| Owner (`postgres` on Supabase, `cashlockuser` locally) | Flyway | Change the schema |
| `cashlock_app` | Spring backend at runtime | `SELECT/INSERT/UPDATE/DELETE` on `app.*`. Insert-only on `audit_log`. No DDL, no RLS bypass |
| `anon`, `authenticated` (Supabase API roles) | PostgREST / Realtime | Nothing in `app` |

Migration `V18__least_privilege_and_rls.sql` does the following:

- Revokes all access to `app` from `PUBLIC` and the Supabase API roles.
- Enables Row Level Security on every table. A role with no policy sees zero rows, so even if `app` were exposed through the Data API by mistake, nothing would leak.
- Gives `cashlock_app` a single permissive policy. Per-user isolation is enforced in the service layer.
- Makes `audit_log` append-only for the backend.

**Why not per-user RLS policies?** They would need the backend to run `SET LOCAL app.user_id = …` at the start of every transaction, so that policies can compare against it. That is doable with Spring, but the Supabase pooler runs in transaction mode, where session state has to be handled with care. It is listed under future work. If Supabase Realtime is enabled for the dashboard, it will need per-user `SELECT` policies for `authenticated` (`user_id = auth.uid()`) anyway.

**Every new table needs:** `ENABLE ROW LEVEL SECURITY` and a `backend_all` policy for `cashlock_app`. Grants are applied automatically by default privileges.

## 5. Audit log

- **What is recorded:** a Postgres trigger records every insert, update and delete on `app.transactions`, including writes that don't go through the API.
- **Data minimisation:** the snapshot leaves out the free-text `description`. Migration V17 also removed descriptions from older audit rows.
- **Tamper resistance:** the backend role can't update or delete audit rows.

## 6. Data deletion

Every user-owned table, including `audit_log`, references `app.users` with `ON DELETE CASCADE`. Deleting a user removes all of their data.

## 7. Secrets

- **All secrets come from environment variables.** Nothing secret is committed.
- **`.env` files are gitignored.** `backend/.env.example` lists the variables without real values.
- **The Supabase anon key is public by design.** The controls in sections 3 and 4 are what make that safe.
- **Local-only credentials:** `docker-compose.yml` and `docker/init/` contain passwords for the local Docker database only.
- **The backend container runs as a non-root user** (`cashlock`, UID 10001). The jar is owned by root and read-only to that user.
- **The Z.AI API key (`ZAI_API_KEY`) is backend-only.** The browser calls `/api/v1/ai/chat`, never Z.AI. It must never go in a `VITE_*` variable, because those are built into the public bundle.

## 8. Ask AI (third-party LLM)

The Ask AI drawer sends questions to Z.AI's GLM model through the backend (`AiController` → `AiService` → `ZaiClient`).

- **Only aggregates leave the backend.** `AiContextBuilder` sends totals per week, month, category, brand and day, plus a six-month trend. It sends no transaction descriptions, locations, card or account details, and no IDs.
- **Notes are searched on the server.** The model can call `sum_spending` with search terms and a date range. `SpendingSearchService` decrypts the user's expenses for that range and matches the terms against notes, category, subcategory and brand names. Only the total, the number of matches and the same per term go back, so the model learns which of its own terms matched but never reads a note. The user ID comes from the JWT, never from the model's arguments, which are validated (at most 20 terms of 2–40 characters, 366 days). A search loads at most 20,000 rows (more → an error asking for a shorter range), and searches of the same dates within one reply reuse the rows already loaded. Terms and results are not logged.
- **The user's questions and the model's replies do go to Z.AI**, along with the summary above. That is a deliberate trade-off for this demo.
- **Nothing is logged.** Prompts, replies and the summary are never logged. Failures log only the HTTP status and Z.AI's error code, never its error message (which can quote the request).
- **The conversation history is untrusted.** The browser sends earlier turns back, so it could forge them. They are capped: at most 11 messages (5 earlier exchanges plus the new question), 1,000 characters per question, 8,000 per earlier answer and 24,000 in all. Earlier turns' reasoning is never accepted or sent back (`clear_thinking: true`); only the backend's own reasoning goes back with a search it asked for, within the same reply. `AiRequestSizeFilter` refuses bodies over 256 KB, or without a `Content-Length`, before they are parsed.
- **Rate limits** (Redis, counted apart from the general API limit): 10 requests a minute and 100 a UTC day per user, then 500 Z.AI calls a UTC day across all users (`ZAI_GLOBAL_REQUESTS_PER_DAY`), so more accounts don't mean a bigger bill. A question that searches makes up to 3 Z.AI calls (at most 4 searches): it counts as one request against the user's limits, but every call counts towards the global cap. A reply already under way isn't cut off, so the cap can be passed by at most two calls per reply in progress. Over a user limit → 429, over the global cap → 503 until midnight UTC.
- **Stream limits** (in memory, per backend instance): one reply at a time per user (a second gets 409) and 8 across all users (more get 503). These are checked before the rate limit, so a refused request doesn't use up quota.
- **Every reply ends.** The upstream body is read with a deadline (`stream-timeout`, 3 minutes) and stops within a quarter of a second of the browser disconnecting, so a stalled Z.AI stream can't hold a slot.
- Streamed replies end with an async re-dispatch, which `SecurityConfig` permits. The original request was already authenticated.

## Runbooks

### First deploy to Supabase/Render

1. **Generate a production keyset** with `./gradlew -q generateEncryptionKeyset`. Store it in a password manager.
2. **In Render, set `CASHLOCK_ENCRYPTION_KEYSET`.** Also set `DATABASE_SSLMODE=require`. `FLYWAY_USER`/`FLYWAY_PASSWORD` must be the owner (`postgres.<project-ref>`).
3. **Deploy.** Flyway runs V17 and V18, which creates `cashlock_app` without a login. The backfill then encrypts existing rows.
4. **Enable the role's login** in the Supabase SQL editor:
   ```sql
   ALTER ROLE cashlock_app WITH LOGIN PASSWORD '<long random password>';
   ```
5. **Switch the backend to the new role.** In Render, set `DATABASE_USER=cashlock_app.<project-ref>` (the Supabase pooler's user format) and `DATABASE_PASSWORD`, then redeploy.

### Local development

`docker/init/02_app_role.sql` creates `cashlock_app` on a fresh volume. For an existing volume, run that file once:

```bash
docker compose exec -T postgres psql -U cashlockuser -d cashlock < docker/init/02_app_role.sql
```

## Known limitations and future work

- **Blind indexes:** encrypt location, brand and card names with a keyed HMAC index for equality lookups.
- **Per-row binding:** add `user_id` to the encryption's associated data (service-level encryption).
- **Per-user RLS** for the backend role via `SET LOCAL`, and `auth.uid()` policies if Realtime is enabled.
- **KMS-wrapped keyset** and automated key rotation.
- **Cookie-based sessions** (httpOnly) instead of `localStorage` tokens in the web app.
- **Shared default categories:** shared default categories and subcategories (`user_id IS NULL`) can currently be edited by any user, which reassigns them to that user. They should be read-only templates, and an edit should create a per-user copy.

## Reporting a vulnerability

This is a portfolio project. Please report issues privately via GitHub's "Report a vulnerability" (Security tab) rather than in a public issue.
