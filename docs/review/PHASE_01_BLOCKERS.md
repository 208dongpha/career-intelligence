# Blocker and dependency matrix

**Status:** Phase 01 local/synthetic foundation authorized. Later phases are
not authorized by this document.

## Phase 01 scope and gates — local/synthetic foundation

The owner approved Phase 01 as a local/synthetic foundation only. It does not
authorize cloud deployment/provisioning, billing, real CVs, or later-phase
features; those require separate approval.

| Blocker | Required evidence / resolution | Gate |
|---|---|---|
| Phase 01 scope boundary | Owner approved local/synthetic foundation only; cloud/deploy, real CVs, billing and later-phase features require separate approval. | Phase 01 and continuous |
| Telegram webhook/command integration | Local grammY routing is wired after configuration/secret pre-body checks, body parsing/limit, and private-chat/owner validation for `/start`, `/help` and the allowlisted `menu:help` callback; no real token, Telegram API/network, inline keyboard rendering or `answerCallbackQuery`. Production webhook/callback delivery remains unverified. | Phase 01 local; Phase 11 production |
| Update replay/idempotency not implemented | Phase 01 defines the typed claim port/decision in `apps/worker/src/update-idempotency.ts` and tests it with a test-only in-memory fake; it is not wired into the webhook and provides no persistence. Phase 02 must implement an atomic durable claim and recovery/retry semantics before side effects. | Phase 01 design; Phase 02 integration |
| CI/workflow and secret handling | Keep workflow permissions minimal; pin/review actions before enabling workflows; scan secrets and validate workflow; no real credentials in fixtures. | Phase 01 and continuous |

### Phase 01 idempotency design (not wired)

`apps/worker/src/update-idempotency.ts` defines a typed key scoped by bot,
owner and update ID, a `claim` store port returning claimed/duplicate/unknown,
and a decision of process/duplicate/unknown. `claimUpdateForProcessing` maps a
thrown or unknown claim to `unknown`, never `process`. The module is not wired
into the webhook; Phase 01 has no effect, persistence or acknowledgement change.
The in-memory fake in the unit test is a test double only, not production
deduplication.

Phase 02 must implement the durable store with an atomic claim before side
effects (for example a unique insert/constraint or transaction on bot + owner +
update_id). It must distinguish claimed/duplicate/unknown, persist lease/expiry
or incomplete-claim state, and define recovery/retry semantics for lost or
partially completed work. Duplicate completed claims must not repeat effects; a
failed or unknown claim must not be acknowledged as successfully processed.
Exactly-once delivery is not assumed; handlers must remain idempotent.

### Phase 01 exit status

- Local Hono/grammY command and allowlisted callback routing, auth/allowlist,
  timing-safe secret and 64 KiB body boundary are implemented and covered by the
  34-test Worker suite.
- A local Wrangler smoke passed for `/health`, a synthetic `/start` webhook and
  a synthetic `menu:help` callback; no Telegram network call was made.
- **Idempotency: PARTIAL / UNMET for durable coverage.** Only the typed port and
  test-only in-memory fake exist; nothing is wired into the webhook and no
  atomic durable claim or persistence exists. This remains a Phase 02 blocker
  before any side effect or production delivery.
- No live Telegram token/API/network, cloud deployment, billing or real CV was
  used.
- Owner approval covers the Phase 01 local/synthetic foundation; final review of
  this integrated slice is pending.

## Later-phase blockers and dependencies

| Phase | Unresolved blocker | Must resolve before feature use |
|---|---|---|
| 02 | Trusted Telegram-to-internal-user mapping; service-role/RLS bypass; authorization on every record; tenant isolation, deletion and private Storage | Before any user data or cross-user capability |
| 03 | Dagster OSS feasibility; persistence/partitions/backfills/UI/cloud execution; GitHub Actions scheduling; zero-cost runtime; first permitted job source and rate limits | Before job ingestion or pipeline claims |
| 04 | Technology source/API/feed terms, quota, attribution, retention and permitted reuse | Before technology source fetch |
| 05 | Secure bounded CV parsing, consent, document threat handling, multilingual embedding and matching benchmarks, private retention/deletion | Before accepting real CVs or claiming matching quality |
| 06 | Exact free-only AI provider/model eligibility, privacy terms, quota enforcement, structured output validation, fallback/circuit behavior | Before any user-data model call |
| 07 | Shared contracts, bounded orchestration, tool authorization, FastMCP client/server interoperability and eligible runtime | Before production agent/MCP capability |
| 09 | Durable runner, delivery outbox, Telegram send/retry/dedup, quiet hours and cancellation | Before scheduled reminders/digests |
| 10 | Full system integration, threat/security tests, recovery, performance and reproducible Data/AI evaluation | Before production-readiness claims |
| 11 | Production deployment topology, backup/restore, monitoring, account eligibility and zero-billing verification | Before any production release |

## Cross-phase ordering rules

- Resolve durable background execution in Phase 03, before enabling the first
  long-running source/pipeline feature. Revalidate the chosen mechanism in
  Phase 05 before document parsing and Phase 09 before notifications; a task
  table or `waitUntil()` is not proof of durable execution.
- If Phase 03 cannot validate a no-cost suitable runner, defer any feature that
  requires background execution; do not defer the dependency past its consumer.
- Check the exact cloud account's eligibility, quotas and billing/payment
  controls immediately before any proposed provisioning, regardless of phase.
  Phase 01 remains local/synthetic and does not authorize it.
- Phase 11 is the production deployment gate, not the first time billing risk
  is considered; no phase may enable billing or incur additional cost.
- A phase gate never implies authorization for a service, data collection,
  production credential, or deployment that has a separate approval requirement.
