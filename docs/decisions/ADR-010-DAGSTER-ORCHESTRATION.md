# ADR-010: Future data orchestration with Dagster OSS

- **Status:** Accepted for future evaluation; implementation deferred to Phase 03.
- **Date:** 2026-11-30

## Context

Career Intelligence requires asset-aware, incremental data orchestration, but
the repository has no production data pipeline. GitHub Actions
scheduling is best-effort and does not itself establish durable task execution.
The project's absolute zero-additional-cost constraint remains in force.

## Decision

The owner selected Dagster OSS as the future Data Engineering orchestration
framework. Intended target:

- Dagster OSS for asset-centric orchestration.
- GitHub Actions for scheduled batch execution, only if validated as suitable.
- Python and Polars for source processing and transformations.
- PostgreSQL and pgvector for persistence, subject to the existing free-tier and
  privacy constraints.
- Dagster Asset Checks integrated with reusable, persisted data quality rules.

## Deferred Phase 03 feasibility

Evaluate persistent metadata storage, partitions, backfills, local UI,
cloud execution, CI/schedule integration, secrets, recovery and the complete
zero-cost/account-eligibility constraints. Measure overhead and confirm support
for independent source failures and idempotent reruns. Cloud account eligibility
and billing controls must be checked before any provisioning.

No Dagster package was installed, no asset was implemented, and no Dagster
runtime has been tested. This decision is a future target choice, not
evidence of feasibility, deployment, or operational capability.
