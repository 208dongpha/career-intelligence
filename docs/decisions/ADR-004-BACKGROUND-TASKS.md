# ADR-004: Background task execution

- **Status:** Candidate strategy; no durable runner selected or deployed.
- **Date:** 2026-11-30

## Context

CV parsing, repository/paper analysis and batch matching can exceed a webhook
request. A task table records state but does not execute work. Worker `waitUntil`
is bounded and not durable. GitHub Actions scheduling is best-effort and
inappropriate for private interactive CV work.

## Decision

Do not claim long-running tasks are operational until a durable runner is
implemented and tested. Cloudflare Queues is the leading candidate for
Worker-native dispatch: current documentation lists a Free allowance and
24-hour retention, with per-message operation costs; exact limits and workload
fit must be verified. If it is not eligible within zero-spend constraints,
defer the affected feature rather than silently use paid infrastructure.

## Required task contract

Persist owner, idempotency key, status, priority, attempt count, lease,
deadline, progress and result reference. Bound retries and execution. Use
dead-letter handling and cancellation where feasible. Acknowledge Telegram
promptly and only promise completion after durable enqueue succeeds. Queue
delivery is not exactly-once; handlers must be idempotent.

## Consequences

No Cloudflare queue, database task model, or cloud recovery behavior is tested.
No task table or cloud runner has been created.

Sources: [Workers waitUntil](https://developers.cloudflare.com/workers/runtime-apis/context/#waituntil),
[Queues pricing](https://developers.cloudflare.com/queues/platform/pricing/),
[Workers limits](https://developers.cloudflare.com/workers/platform/limits/).
