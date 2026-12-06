# Phase 02 local PostgreSQL harness

**Status:** Local/synthetic Phase 02 implementation only. It is not a Supabase
project, a production migration, or evidence of production RLS, pooling,
backup, or object-storage behavior.

## What is implemented

`migrations/0001_phase02_identity.sql` creates the additive `app` schema:

| Table | Purpose |
|---|---|
| `app.users` | Backend-created internal user UUID and status. |
| `app.telegram_subjects` | Bot-scoped numeric Telegram subject mapped to one internal user; the primary key is `(bot_id, telegram_user_id)` and `(bot_id, user_id)` is unique. |
| `app.user_settings` | Locale, onboarding status/step, JSONB preferences and update time. |
| `app.update_claims` | Durable update claim keyed by `(bot_id, owner_user_id, telegram_update_id)` with status, attempt count, lease token/expiry, last error and timestamps. |

RLS is enabled on all four tables. No policies exist, so a non-owner role is
default-denied. The local harness connects as the `postgres` table owner, which
bypasses RLS; service-level ownership checks are therefore mandatory and are the
tested boundary. This is **not** a production RLS implementation.

`postgres-phase02-store.ts` implements the Worker's `Phase02Store` port with:

- backend-derived user UUIDs and idempotent subject resolution;
- tenant-scoped settings/onboarding/deletion queries;
- atomic claim before handler side effects via a transaction, per-key advisory
  lock, row lock and unique primary key;
- `processing`/`completed`/`failed` states, bounded attempts, lease expiry and
  lease-token fencing for completion/failure.

`phase02-test-harness.ts` validates a dedicated local synthetic target before it
creates a pool, then checks the connected database name before any destructive
reset or migration. `apps/worker/test/phase02-postgres.test.ts` exercises target
validation, migration replay, bot-scoped uniqueness, restart persistence,
cross-user denial, cascade deletion, concurrent claims, lease recovery,
stale-token rejection and webhook integration.

## Local database

The Phase 02 verification used the official `postgres:16-alpine` image with a
synthetic password and a non-default host port:

```powershell
docker run -d --name phase02-postgres `
  -e POSTGRES_PASSWORD=synthetic_test_password `
  -e POSTGRES_DB=career_intelligence_test `
  -p 55432:5432 postgres:16-alpine
```

The harness defaults to the dedicated local database
`career_intelligence_test` on `127.0.0.1:55432`. Override only with
`PHASE02_TEST_DATABASE_URL`; generic `DATABASE_URL` is deliberately ignored.
The override must be a loopback PostgreSQL URL whose database name is exactly
`career_intelligence_test` and which has no query parameters or fragments.
Validation runs before a pool is created, so an invalid target cannot execute
`DROP SCHEMA`. The harness also checks `current_database()` before any reset or
migration. Errors never print the connection URL or password.

Run:

```powershell
npm --prefix apps/worker test
npm --prefix apps/worker run test:pg
npm --prefix apps/worker run typecheck:db
```

`npm test` is unit-only and explicitly excludes the PostgreSQL file, so it runs
without a database. `test:pg` runs the dedicated PostgreSQL file and fails
visibly if the database is unavailable or the target is invalid; it does not
skip to green. The current local run is **52 unit tests** and **17 PostgreSQL
tests** (11 integration plus 6 safety tests). The safety tests reject
non-dedicated database names, remote hosts and query-parameter overrides, and
verify a wrong-database pool cannot reach `DROP SCHEMA`. Never use a real
password or production database URL in this repository.

## Deletion and storage boundary

Deleting `app.users` cascades to the subject mapping, settings and update claims
in the local schema. No document/object storage, embeddings, backups or
provider-side copies exist in Phase 02, so no Storage deletion claim is made.
Private object storage access/deletion remains a later-phase gate.
