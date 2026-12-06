# ADR-008: Database and document storage

- **Status:** Supabase PostgreSQL/pgvector and private Storage retained as target.
  A local PostgreSQL 16 Phase 02 subset is implemented/tested; production
  schema, RLS, pooling, retention and Storage remain provisional.
- **Date:** 2026-11-30; local Phase 02 evidence 2026-12-06.

## Context

The owner selected Supabase PostgreSQL as primary source of truth and private
Storage as a target. Proposed complete schema and retention periods are not
approved migrations. Free projects may pause and have bounded database/storage
quotas. Service-role access bypasses RLS.

## Decision

Use progressive SQL migrations only when a phase requires a domain. Preserve
source lineage, stable IDs, idempotency constraints and user ownership. Begin
with B-tree indexes/full-text search; use pgvector exact search until benchmark
evidence justifies an approximate index. Never create the entire proposed
entity list at once.

Before user data: verify region, pause behavior, storage/egress quotas, backups,
private object access, deletion semantics, connection pooling and RLS identity
propagation. Backend authorization remains mandatory.

The local Phase 02 subset uses an `app` schema with `users`,
`telegram_subjects`, `user_settings` and `update_claims`. It enables RLS with no
policies, but the local `postgres` owner bypasses RLS; service-level ownership
checks are the tested boundary. The update claim uses a transaction, advisory
lock, row lock, unique key, lease token and bounded attempts. This is local
PostgreSQL evidence, not a Supabase or production migration.

## Consequences

A local PostgreSQL 16 migration has been applied and replayed in the Phase 02
test harness. It is not a Supabase migration. Retention values in
`V3_DATA_MODEL.md` are proposals only. No Supabase connectivity, non-owner RLS,
pooling, private Storage, pgvector, backup deletion or production deletion test
is claimed.

Sources: [Supabase billing](https://supabase.com/docs/guides/platform/billing-on-supabase),
[free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing),
[RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).
