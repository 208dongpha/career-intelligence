# Data Engineer portfolio — Career Intelligence V3

**Status: Initial project description, not a claim of completed production work.**

## Problem and target

Design a personal career-intelligence platform with a reusable ingestion and
data-product layer behind a Telegram interface. Target architecture proposes
incremental source adapters and Bronze/Silver/Gold processing with lineage,
quality gates, idempotency and owner-facing run status.

## Verified evidence to date

- Repository contains a local Worker health-check/webhook-auth PoC, not a
  deployed data pipeline.
- Research documents candidate source, cost, runtime and data-model constraints.
- No job/technology adapter, Bronze/Silver/Gold pipeline, quality framework,
  lineage persistence or operational metric is implemented. A local Phase 02
  PostgreSQL identity/settings/update-claim migration exists, but it is not a
  data pipeline.
- Worker/FastMCP local tests, including the Phase 02 PostgreSQL integration
  tests, do not measure ingestion throughput or data quality.

## Architecture and trade-offs

See `docs/architecture/V3_SYSTEM_ARCHITECTURE.md`,
`docs/architecture/V3_DATA_MODEL.md`, and `docs/diagrams/`. The proposed split
uses Python for source-specific ingestion and parsing, PostgreSQL for
transactional normalization/joins/aggregation, and a durable runner only after
free-tier feasibility is proven. No dbt/Airflow/Spark/Kafka is justified yet.

## Measured results

None for V3 data engineering. Do not add résumé bullets until implementation
and reproducible measurements exist.

## Interview discussion points

- Checkpoint advancement must follow durable persistence.
- Source failures should be isolated; lineage and idempotency must survive
  canonical entity resolution.
- Free-tier quotas and scheduling are not production reliability guarantees.
- Explain how quality gates, quarantine, recovery, retention and privacy will
  be validated before enabling a source.
