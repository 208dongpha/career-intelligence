# ADR-008: Database and document storage

- **Status:** Supabase PostgreSQL/pgvector and private Storage retained as target;
  detailed schema/retention provisional.
- **Date:** 2026-11-30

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

## Consequences

No application migration has been applied.
Retention values in `V3_DATA_MODEL.md` are proposals only. No Supabase
connectivity, RLS, private Storage, pgvector or deletion test is claimed.

Sources: [Supabase billing](https://supabase.com/docs/guides/platform/billing-on-supabase),
[free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing),
[RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).
