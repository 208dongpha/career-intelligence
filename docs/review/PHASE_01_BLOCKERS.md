# Blocker and dependency matrix

**Status:** Phase 01 local/synthetic slice accepted by owner; Phase 02
local/synthetic database/identity implementation has architect technical review
accepted and owner commit/push authorization, with owner final acceptance
pending. Later phases and cloud/provision/deploy are not authorized by this
document.

Phase 02 is authorized for local/synthetic database/identity work only. No cloud
provisioning/deployment, real CVs or production data, paid services,
commits/pushes, or production PostgreSQL/RLS claim is authorized. The local
Phase 02 implementation has architect technical review accepted and owner
commit/push authorization: a PostgreSQL 16 identity, settings/onboarding,
tenant-isolation and durable-claim slice passed local integration tests. Owner
final acceptance remains pending. Production Supabase/cloud PostgreSQL, RLS
policies, pooling, backup and private Storage remain unverified.

## Phase 01 scope and gates — local/synthetic foundation

The owner approved Phase 01 as a local/synthetic foundation only. It does not
authorize cloud deployment/provisioning, billing, real CVs, or later-phase
features; those require separate approval.

| Blocker | Required evidence / resolution | Gate |
|---|---|---|
| Phase 01/02 scope boundary | Owner accepted Phase 01 local/synthetic and authorized Phase 02 local/synthetic database/identity work only; cloud/deploy, real CVs, billing and later-phase features require separate approval. | Phase 01/02 and continuous |
| Telegram webhook/command integration | Local grammY routing is wired after configuration/secret pre-body checks, body parsing/limit, and private-chat/owner validation for `/start`, `/help` and the allowlisted `menu:help` callback; no real token, Telegram API/network, inline keyboard rendering or `answerCallbackQuery`. Production webhook/callback delivery remains unverified. | Phase 01 local; Phase 11 production |
| Update replay/idempotency | Phase 01 defined the typed claim port/decision in `apps/worker/src/update-idempotency.ts` with a test-only fake. Phase 02 now implements and wires a local PostgreSQL claim keyed by bot/owner/update ID, with lease token, bounded attempts, recovery and duplicate completion. Exactly-once delivery and production recovery remain unclaimed. | Phase 01 design; Phase 02 local; production hardening later |
| CI/workflow and secret handling | Keep workflow permissions minimal; pin/review actions before enabling workflows; scan secrets and validate workflow; no real credentials in fixtures. | Phase 01 and continuous |

### Phase 01 idempotency design to Phase 02 local implementation

Phase 01 defined a typed key scoped by bot, owner and update ID, a `claim` store
port, and a decision of process/duplicate/unknown. `claimUpdateForProcessing`
maps a thrown or unknown claim to `unknown`, never `process`. In Phase 01 the
module was not wired into the webhook and the in-memory fake was a test double
only.

Phase 02 now extends that module and wires it into the webhook. The local
PostgreSQL store claims atomically with a unique
`(bot_id, owner_user_id, telegram_update_id)` row, transaction-scoped advisory
lock and row lock. It records `processing`/`completed`/`failed`, attempt count,
lease expiry and a fencing token; completion/failure must present the current
token. A bounded attempt limit stops repeated failure. Completed duplicates do
not repeat work; active leases, failed/unknown claims and stale completions are
not acknowledged as success. The tests cover concurrent claims, restart
persistence, lease recovery, stale-token rejection and webhook integration.

This is local/synthetic evidence only. Exactly-once delivery is not assumed,
handlers must remain idempotent, and production failure recovery, connection
pooling, retention/cleanup and database-role isolation remain open.

### Phase 01 exit status

- Local Hono/grammY command and allowlisted callback routing, auth/allowlist,
  timing-safe secret and 64 KiB body boundary are implemented and covered by the
  34-test Worker suite.
- A local Wrangler smoke passed for `/health`, a synthetic `/start` webhook and
  a synthetic `menu:help` callback; no Telegram network call was made.
- **Phase 01 idempotency: UNMET in the Phase 01 slice.** Only the typed port and
  test-only in-memory fake existed there. Phase 02 later added and wired the
  local PostgreSQL claim; see `PHASE_02_V3_REPORT.md`. Production delivery and
  exactly-once behavior remain unclaimed.
- No live Telegram token/API/network, cloud deployment, billing or real CV was
  used.
- Owner accepted the Phase 01 local/synthetic slice on 2026-12-06 and authorized
  Phase 02 local/synthetic database/identity work. The Phase 02 local
  implementation and evidence are recorded in `PHASE_02_V3_REPORT.md`; architect
  technical review is accepted, owner commit/push is authorized, and owner final
  acceptance plus production hardening remain pending.

## Later-phase blockers and dependencies

| Phase | Unresolved blocker | Must resolve before feature use |
|---|---|---|
| 02 | Local identity mapping, tenant-scoped settings/onboarding, deletion and durable update claims are implemented/tested; architect technical review accepted and owner commit/push authorized; owner final acceptance pending; production DB access/pooling/RLS, service-role bypass, backup and private Storage remain unresolved | Before any real user data, cloud database or cross-user production capability |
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
  Phase 01 and Phase 02 remain local/synthetic and do not authorize it.
- Phase 11 is the production deployment gate, not the first time billing risk
  is considered; no phase may enable billing or incur additional cost.
- A phase gate never implies authorization for a service, data collection,
  production credential, or deployment that has a separate approval requirement.
