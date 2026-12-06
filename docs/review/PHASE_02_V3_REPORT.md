# Phase 02 V3 report — local/synthetic database and identity

**Status:** Local/synthetic implementation and corrective safety/evidence pass
complete. Architect technical review accepted the approved local/synthetic
scope; owner authorized commit/push of the reviewed work. Owner final acceptance
and Phase 03 remain pending. This is not a production database, production RLS,
private Storage, cloud deployment or live Telegram claim.

**Date:** 2026-12-06

## Scope and authorization

The owner accepted the Phase 01 local/synthetic slice on 2026-12-06 and
authorized Phase 02 for local/synthetic database/identity work only. This slice
did not provision or deploy cloud resources, use real CVs or production data,
activate billing or paid services, commit/push, or contact Telegram.

The work used a local `postgres:16-alpine` container on host port `55432` with a
synthetic password and database. No Supabase project, Hyperdrive binding,
production connection pool or object store was configured.

## Outcome

Implemented and verified locally:

- additive PostgreSQL migration for internal users, bot-scoped Telegram
  subjects, settings/onboarding and durable update claims;
- backend-derived internal UUIDs and idempotent subject resolution;
- tenant-scoped settings/onboarding reads, writes and cascade deletion;
- atomic update claims with `processing`/`completed`/`failed` state, lease
  expiry, lease-token fencing and bounded attempts;
- webhook wiring after the existing secret, private-chat and owner checks;
- 52/52 unit tests in 3 files, plus 17/17 PostgreSQL tests (11 integration and
  6 target-safety tests);
- migration replay, two-identity isolation, concurrent-claim, restart,
  recovery, duplicate-completion, stale-token and destructive-target safety
  tests.

Not implemented or verified: Wrangler-to-PostgreSQL runtime binding, Supabase
connectivity, connection pooling, non-owner DB roles/policies, production RLS,
backup/restore, private Storage, retention jobs, rate limiting, audit logging
and live Telegram delivery.

## Implementation

### Schema

`db/migrations/0001_phase02_identity.sql` creates the `app` schema:

| Table | Shape and constraints |
|---|---|
| `app.users` | `id uuid` default `gen_random_uuid()`, `created_at`, `status` (`active`/`deleted`). |
| `app.telegram_subjects` | `bot_id`, `telegram_user_id`, `user_id`, `created_at`; primary key `(bot_id, telegram_user_id)`; unique `(bot_id, user_id)`; cascade on user deletion. |
| `app.user_settings` | `user_id` primary key, `locale` (`en`/`vi`), `onboarding_status`, `onboarding_step`, object-only `preferences jsonb`, `updated_at`; cascade on user deletion. |
| `app.update_claims` | primary key `(bot_id, owner_user_id, telegram_update_id)`, `status`, `attempt_count`, `lease_token`, `lease_expires_at`, `last_error`, timestamps; cascade on user deletion; index on `(status, lease_expires_at)`. |

RLS is enabled on all four tables with no policies. The local harness connects as
the `postgres` table owner, which bypasses RLS. Backend ownership checks are the
tested boundary; this is not production RLS evidence.

### Identity and tenant boundary

The webhook preserves the Phase 01 order: configuration check, timing-safe
secret check, bounded body parse, private-chat check, sender/chat equality and
owner allowlist. Only then does it resolve the numeric `from.id` to an internal
UUID and claim the update. A missing store returns `503
DATABASE_NOT_CONFIGURED`; a store resolution failure returns `503
IDENTITY_UNAVAILABLE`.

`app.telegram_subjects` is unique per bot and maps to one internal UUID. The
service asserts `actorUserId === targetUserId` before settings/onboarding reads,
writes or deletion, and the PostgreSQL store queries by that internal UUID.
Tests use two synthetic identities and verify denial for cross-user reads,
writes and deletion. Deletion of `app.users` cascades to the subject, settings
and claim rows.

### Settings and onboarding

Settings support `en`/`vi`, JSONB preference merging and four onboarding states:
`pending`, `in_progress`, `skipped`, `completed`. Steps are `welcome`, `locale`,
`preferences` and `done`. `/start` begins onboarding. Skipping preserves the
current step; resuming returns to that step rather than restarting at `welcome`.
The local service and PostgreSQL tests cover skip/resume/completion and restart
persistence.

This slice exposes onboarding at the service layer; it does not add `/settings`,
`/skip` or `/resume` Telegram commands. No user-facing settings UI is claimed.

### Durable update claim

`apps/worker/src/update-idempotency.ts` now defines the claim key
`(botId, ownerId, updateId)`, claimed/in-progress/failed/duplicate outcomes,
lease-token completion/failure, and a decision policy that never maps a thrown
or unknown claim to `process`.

`db/postgres-phase02-store.ts` claims inside a transaction using:

- a transaction-scoped advisory lock on the key;
- a unique primary key on `(bot_id, owner_user_id, telegram_update_id)`;
- `SELECT ... FOR UPDATE` for an existing row;
- database-clock lease comparison;
- a fresh `lease_token` on every claim/reclaim;
- a maximum of three attempts and a 30-second default lease.

Completed duplicates return `duplicate` and do not run the handler. An active
lease returns `in-progress`; an exhausted/unknown claim returns `failed`; stale
completion/failure with an old token is rejected. The webhook acknowledges
success only after `complete` returns true. Exactly-once delivery is not
claimed; handlers must remain idempotent, and a crash after side effects but
before completion can still repeat those effects on retry.

### Webhook response changes

Phase 01 `401`/`403`/`400`/`413`/`503 NOT_CONFIGURED` contracts and the
synthetic result shape are preserved. Intentional additions:

| Situation | Response |
|---|---|
| First claim processed | `200` with `processing: "completed"` and `result` |
| Completed duplicate | `200` with `processing: "duplicate-completed"` and no result |
| Active lease | `409 {"error":{"code":"UPDATE_IN_PROGRESS"}}` |
| Exhausted/unknown claim | `503 {"error":{"code":"CLAIM_FAILED"}}` |
| Lease lost before completion | `409 {"error":{"code":"UPDATE_LEASE_LOST"}}` |
| No Phase 02 store | `503 {"error":{"code":"DATABASE_NOT_CONFIGURED"}}` |
| Identity resolution failure | `503 {"error":{"code":"IDENTITY_UNAVAILABLE"}}` |
| Processing failure | `500 {"error":{"code":"PROCESSING_FAILED"}}` |

Existing tests were updated for the added `processing` field and duplicate
behavior. No Phase 01 boundary test was removed or weakened.

## Verification

Environment: Docker `postgres:16-alpine`, PostgreSQL 16.15, database
`career_intelligence_test`, host `127.0.0.1:55432`, synthetic credentials.

| Command | Observed result |
|---|---|
| `npm --prefix apps/worker test` | **52 passed** in 3 files, unit-only; PostgreSQL file explicitly excluded |
| `npm --prefix apps/worker run test:pg` | **17 passed** in 1 file (11 integration + 6 safety) |
| Invalid target: `PHASE02_TEST_DATABASE_URL=postgres://postgres@127.0.0.1:55432/postgres npm --prefix apps/worker run test:pg` | **exit 1**, 0 tests; validation failed before pool creation; no URL/password printed |
| Unavailable PostgreSQL: `PHASE02_TEST_DATABASE_URL=postgres://postgres@127.0.0.1:59999/career_intelligence_test npm --prefix apps/worker run test:pg` | **exit 1**; 6 safety tests passed, integration suite failed in `beforeAll` (11 skipped) with a credential-free error |
| `npm --prefix apps/worker run typecheck` | PASS (`tsc --noEmit`) |
| `npm --prefix apps/worker run typecheck:db` | PASS (`tsc -p ../../db/tsconfig.json`) |
| `git diff --check` | PASS; line-ending notices only |
| `npm --prefix apps/worker audit --omit=dev` | 0 vulnerabilities |
| `npm --prefix apps/worker audit` | 3 high advisories in the existing Wrangler/miniflare/`ws` dev toolchain |

PostgreSQL integration and safety coverage:

- target validation rejects non-dedicated database names, remote hosts and
  query-parameter overrides before any pool is created;
- generic `DATABASE_URL` is ignored and cannot select the destructive target;
- a pool connected to a non-dedicated database cannot reach `DROP SCHEMA`;
- validation errors do not print connection URLs or passwords;
- migration replay without dropping data;
- same bot/subject resolves to the same UUID; a different bot gets a different
  UUID;
- duplicate subject and duplicate `(bot, user)` inserts violate unique
  constraints;
- settings/onboarding survive a new store instance (restart persistence);
- cross-user reads, writes and deletion are denied;
- deletion removes user, subject, settings and claims;
- six concurrent claims produce exactly one `process` and five `in-progress`;
- an expired lease is reclaimed with a new token and attempt count;
- the old token cannot complete after reclaim;
- the attempt bound ends in `failed`;
- `401`/`403` requests create no identity or claim rows;
- a real webhook completes once, then returns `duplicate-completed` with
  `attempt_count = 1` and unchanged settings timestamp;
- in-progress returns `409`, exhausted returns `503`, missing store returns
  `503`;
- identity-resolution failure returns `503` and processing failure returns
  `500` without acknowledging success;
- a lost lease returns `409 UPDATE_LEASE_LOST` without acknowledging success.

The local webhook smoke is the Hono handler plus the real PostgreSQL store in
the integration test. It is not a Wrangler runtime database test and does not
contact Telegram.

A separate local Wrangler smoke (`wrangler dev`, no cloud) returned
`200 {"status":"ok"}` for `/health` and, for an authenticated synthetic
`/start`, `503 {"error":{"code":"DATABASE_NOT_CONFIGURED"}}`. That is the
expected fail-closed result because `wrangler dev` has no `PHASE02_STORE`
binding. No Telegram network call was made.

## External behavior checks

Reviewed against current official documentation:

- PostgreSQL 16 row security: table owners normally bypass RLS unless `FORCE
  ROW LEVEL SECURITY` is used, and enabled RLS with no policies is default-deny
  for non-owners — <https://www.postgresql.org/docs/16/ddl-rowsecurity.html>.
- PostgreSQL advisory locks are transaction-scoped with
  `pg_advisory_xact_lock` — <https://www.postgresql.org/docs/16/functions-admin.html>.
- Supabase RLS: `service_role` bypasses RLS, grants and policies are separate,
  and policy tests through the actual role/connection are required —
  <https://supabase.com/docs/guides/database/postgres/row-level-security>.
- Cloudflare Workers bindings are declared resources on `env`; local development
  simulates them or uses remote bindings. Phase 02 uses an injected store rather
  than a real Worker DB binding —
  <https://developers.cloudflare.com/workers/runtime-apis/bindings/>.

## Documentation and diagram updates

- `README.md`, `apps/worker/README.md`, `db/README.md`: current local status,
  unit-only versus PostgreSQL commands, response changes, target safety and
  runtime limitations.
- `AGENTS.md`: direct OpenCode V2 API handoff workflow with private session ID,
  returned message ID/content verification, owner-relay fallback and no
  hardcoded session/pane IDs. Herdr remains assignment/discovery only.
- `docs/architecture/V3_DATA_MODEL.md`, `docs/data/DATA_DICTIONARY.md`,
  `docs/data/DATA_RETENTION_POLICY.md`: implemented local subset versus
  proposed production model and retention.
- `docs/security/THREAT_MODEL.md`: local claim/tenant evidence and remaining
  service-role/RLS/Storage gaps.
- `docs/decisions/ADR-003-TELEGRAM-IDENTITY-DATABASE-AUTH.md`,
  `docs/decisions/ADR-008-DATABASE-STORAGE.md`: local implementation status.
- `docs/diagrams/phase02-local-data-model.dbml`: implemented-local schema;
  `container-architecture.mmd` now labels the local PostgreSQL/grammY POCs;
  proposed diagrams remain labeled as proposed.
- `docs/review/PHASE_01_V3_REPORT.md`,
  `docs/review/PHASE_01_BLOCKERS.md`,
  `docs/architecture/V3_DEVELOPMENT_ROADMAP.md`,
  `docs/architecture/V3_REQUIREMENTS.md`: Phase 02 status and gate wording.

## Phase 02 exit criteria

| Criterion | Status |
|---|---|
| Additive local migration for identity/settings/claims | Met locally |
| Bot-scoped unique Telegram subject and backend UUID | Met locally |
| Tenant-scoped settings/onboarding reads, writes, deletion | Met locally for these resources |
| Two synthetic identities and cross-user denial | Met locally |
| Cascade deletion of local rows | Met locally |
| Atomic durable update claim before handler side effects | Met locally |
| Completed duplicate does not repeat work | Met locally |
| In-progress/failed/unknown not acknowledged as success | Met locally |
| Concurrency, restart, failure and bounded recovery tests | Met locally |
| Lease fencing for stale workers | Met locally |
| Phase 01 response contracts preserved | Met locally; intentional additions tested |
| PostgreSQL integration | Met locally (11 integration + 6 safety tests) |
| `test:pg` fails visibly when PostgreSQL is unavailable or target invalid | Met locally; exit 1, no skip-to-green |
| RLS/service-role/Storage review | Review recorded; production RLS/Storage unverified |
| Production Supabase/cloud PostgreSQL, pooling, backup | Not verified |
| Private object Storage access/deletion | Not implemented or verified |
| Architect review / owner acceptance | Architect technical review accepted for local/synthetic scope; owner commit/push authorized; owner final acceptance pending |

## Changed files

- `apps/worker/src/phase02.ts` (new): identity/settings/onboarding service and
  in-memory test store.
- `apps/worker/src/update-idempotency.ts`: durable claim contract and decision
  policy.
- `apps/worker/src/index.ts`: claim/complete/fail wiring and response codes.
- `apps/worker/src/bot.ts`: exported synthetic bot ID for claim scoping.
- `apps/worker/test/phase02.test.ts` (new), `phase02-postgres.test.ts` (new),
  `index.test.ts`, `update-idempotency.test.ts`: unit/integration coverage.
- `db/migrations/0001_phase02_identity.sql`, `db/postgres-phase02-store.ts`,
  `db/phase02-test-harness.ts`, `db/tsconfig.json`, `db/README.md` (new).
  The harness now validates the dedicated local target before pool creation,
  ignores generic `DATABASE_URL`, checks `current_database()` before destructive
  SQL, and emits credential-free errors.
- `apps/worker/package.json`, `apps/worker/package-lock.json`, `package.json`:
  local `pg` test dependency; `test` is unit-only and `test:pg` is the explicit
  dedicated-database run.
- `AGENTS.md`: pane workflow now requires direct OpenCode V2 API handoff with
  exact message ID/content verification, owner-relay fallback, and no
  hardcoded session/pane IDs. Herdr is not the primary handoff path.
- README, architecture/data/security/decision/diagram/report documents listed
  above.

## Limitations and remaining gates

- `npm test` is unit-only (52 tests) and explicitly excludes the PostgreSQL
  file; a green unit run is not PostgreSQL evidence. `test:pg` is the only
  PostgreSQL run and requires the dedicated local database.
- `wrangler dev` has no database binding; a valid webhook returns `503
  DATABASE_NOT_CONFIGURED` unless a `PHASE02_STORE` is injected by a test or
  harness. The PostgreSQL integration is through Vitest/Hono, not Wrangler.
- Settings/onboarding are service-level in this slice; no `/settings`, `/skip`
  or `/resume` Telegram commands were added.
- The local database uses the `postgres` owner, which bypasses RLS. No
  non-owner role, policy, pooled connection or production RLS test exists.
- No Supabase, Hyperdrive, cloud PostgreSQL, connection pooling, backup,
  restore or point-in-time recovery test exists.
- No private object storage exists; document/Storage deletion remains a later
  gate.
- Identity resolution is idempotent but can create a user/settings row before
  the claim is acquired, because the claim key uses the internal UUID. A claim
  failure can leave an otherwise unused local user row.
- Update claims have no retention/cleanup job. They cascade on local user
  deletion only.
- Exactly-once delivery is not claimed. A crash after an external side effect
  but before completion can repeat that effect; future handlers must be
  idempotent or use an outbox.
- No rate limiting, audit log, content-type policy, production observability or
  load test was added.
- No live Telegram token, webhook delivery, Bot API call or send/reply occurred.
- The full dev dependency audit still reports 3 high advisories in the existing
  Wrangler/miniflare/`ws` toolchain; `npm audit --omit=dev` is clean. This slice
  did not change that toolchain.
- The local schema uses PostgreSQL 16 built-in `gen_random_uuid()` and
  transaction advisory locks; portability to a different database or pooled
  proxy is not verified.

## Review status

Architect technical review accepted the approved local/synthetic scope. The
owner authorized commit/push of the reviewed work; owner final acceptance and
Phase 03 remain pending. This report records local implementation evidence and
limitations; it is not production approval or authorization for Phase 03.
