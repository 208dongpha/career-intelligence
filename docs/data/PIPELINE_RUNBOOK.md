# V3 data pipeline runbook — target operations

**Status:** Proposed operator guide. No production pipeline is deployed; do not
use as evidence of operational capability.

## Before enabling a source

1. Record official access route, terms/permission, fields, rate limits,
   retention, attribution and verification date.
2. Define versioned source schema, stable identity, pagination/checkpoint
   semantics, retryable errors and rate-limit response.
3. Add synthetic valid/invalid/duplicate/schema-change fixtures and contract
   tests.
4. Verify secrets are runtime-injected and absent from logs/fixtures.

## Target run sequence

1. Create `pipeline_run_id`; record code/config version.
2. Execute independent source tasks with bounded concurrency.
3. Fetch incrementally with rate-limit-aware exponential backoff and jitter.
4. Durably persist Bronze before advancing that source checkpoint.
5. Validate and route invalid records to quarantine with reason.
6. Normalize and upsert Silver idempotently while preserving source links.
7. Build only affected Gold products; persist quality and task metrics.
8. Evaluate notification rules and write a transactional outbox entry.
9. Report observed run/task counters and source freshness to owner-only status.

## Failure and recovery

- Retry only classified transient failures with bounded attempts and jitter.
- Keep source failures isolated; do not advance failed source checkpoints.
- Re-run by source/cursor or bounded date range with the same idempotency key.
- Reprocessing must be safe; do not remove lineage when canonical records merge.
- Inspect quarantine and dead-letter reason/count without exposing payloads.
- Do not claim recovery until a failure-injection test demonstrates it.

## Free-runtime limitation

GitHub Actions schedules are best-effort and not an always-on queue. Worker
`waitUntil()` is bounded and not durable. Cloudflare Queues is a candidate, not
an implemented runner; confirm current account quota, retention and billing
controls before any approved experiment. Supabase storage alone does not execute
tasks. Do not use the laptop as a production scheduler.

## Observability

Report actual fetched/inserted/updated/skipped/rejected/duplicate counts,
duration, task status/retries, source availability, freshness, quality failures,
dead-letter count and storage use where measured. Label unavailable metrics
`not collected`; never substitute estimates or test fixtures as production
metrics.
