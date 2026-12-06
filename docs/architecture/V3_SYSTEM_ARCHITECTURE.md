# Career Intelligence V3 — system architecture

**Status:** Target architecture; Phase 01 local foundation accepted and Phase 02
local database/identity implementation complete with architect technical review
accepted and owner commit/push authorization; owner final acceptance pending.
Not deployed.

**Verified:** 2026-11-30; local Phase 02 evidence 2026-12-06.

## Purpose and constraints

V3 is a Telegram-first personal assistant for career development and technology
intelligence. It must not require the owner's
laptop to stay online, must not communicate with employers, and must not incur
additional cost. A free-tier allowance is neither guaranteed uptime nor proof
of production feasibility.

This is a production-oriented target with evidence labels, not a claim of a
deployed system. Data Engineering and AI Engineering are first-class subsystems;
Telegram is a presentation/interaction layer only. Diagram sources are in
`docs/diagrams/`; the C4/context and deployment views are proposals.

## Target context

```mermaid
flowchart TD
  User --> Telegram[Telegram Bot API]
  Telegram --> Worker[Cloudflare Worker: webhook]
  Worker --> Bot[Hono + grammY]
  Bot --> Router[Intent/task router]
  Router --> Workflow[Deterministic domain workflows]
  Router --> Agent[One bounded hybrid AI orchestrator]
  Agent --> Gateway[Free-only provider gateway]
  Agent --> Contracts[Versioned tool contracts]
  Contracts --> Domain[Worker domain services]
  Contracts -. optional deployment .-> MCP[FastMCP server]
  Domain --> DB[(Supabase PostgreSQL + pgvector)]
  MCP --> InternalAPI[Authenticated internal API]
  InternalAPI --> DB
  DB --> Storage[Private document storage]
  Actions[GitHub Actions: best-effort batch] --> Pipelines[Python collectors / processing]
  Pipelines --> DB
  DB --> Outbox[Notification outbox]
  Outbox --> Worker
```

The diagram shows the target, not deployed services or proven cross-platform
connectivity. Avoid duplicating domain logic in Worker TypeScript and FastMCP
Python: use shared JSON Schema contracts and an authenticated domain API where
cross-runtime calls are justified. FastMCP production hosting remains
conditional on independently validating free runtime, authentication, limits,
and availability.

## Request path

1. Telegram sends an HTTPS webhook update with the configured secret-token
   header. The Worker validates it before parsing/processing the update.
2. Accept private chats only. Resolve the numeric Telegram user ID from the
   authenticated update, compare with an owner allowlist, and map to an
   internal UUID. Never accept an identity selected by the model or a username.
3. Deduplicate Telegram `update_id`; route commands and callbacks to deterministic
   handlers. Natural language may use one bounded AI orchestrator.
4. The AI layer can call only allowlisted, typed tools. Validate arguments and
   enforce user/resource ownership outside the model. Verify sources/results
   before replying; treat all external content as untrusted.
5. Return promptly for long work and persist a task/outbox item only when a
   tested, durable runner exists. A database task row alone does not execute
   work.

## Identity, database and privacy boundary

Telegram identity authenticates the bot interaction only when combined with
valid webhook provenance and the owner allowlist. The backend, not the model,
derives the internal user UUID. Every private query/mutation scopes by that
UUID and verifies ownership. If the backend uses Supabase service-role access,
that credential bypasses RLS; therefore use explicit server-side authorization
and consider narrow database functions with verified user context. Do not
describe RLS as the sole control or trust client-settable identity claims.
Document and test the exact connection/RLS mechanism before multi-user access.

CVs and conversations are sensitive. Store documents privately; require consent
before external model processing; redact unnecessary identifiers; never log raw
CVs or secrets. Telegram bot chats are not end-to-end encrypted. Retention and
deletion must be enforceable across storage, derived data, cache, and backups.

## Execution and deployment posture

- **Interactive control plane:** Cloudflare Workers + Hono + grammY, webhook
  model. Free limits and account billing controls must be checked before any
  deployment.
- **Database:** Supabase PostgreSQL/pgvector and private Storage, retained as the
  proposed primary store, subject to free-tier pause/storage limits.
- **Batch data:** Python 3.12+ pipeline on GitHub Actions is a candidate for
  public-source ingestion and synthetic evaluation only; scheduled execution
  is best-effort and is not a durable interactive worker.
- **MCP:** FastMCP local/CI first. Production FastMCP is optional/conditional;
  Worker-native domain tools can unblock the bot without pretending Workers
  execute arbitrary Python.
- **Background work:** candidate Workers Queues or other verified zero-cost
  execution must be tested before called operational. `waitUntil()` is not a
  durable queue. GitHub Actions is not always-on.
- **AI:** provider-independent gateway with explicit free-model allowlist and
  no paid fallback. Degrade to deterministic behavior or transparent
  unavailability when free quota is exhausted.

## Progressive domain boundaries

Initial domains: Telegram interaction/identity; job and technology item
contracts; CV/profile; matching; AI orchestration; MCP adapters; tracker and
notification outbox. Add storage and tables only with the phase that first uses
them. The complete candidate relational model is in
`V3_DATA_MODEL.md`; it is not an instruction to create every table at once.

## Data Engineering boundary

Use versioned source adapters and contracts. A pipeline run owns source-specific
tasks/checkpoints; each source should fail independently. Persist permitted
source records to Bronze before validation/normalization, preserve raw records
during their approved retention, quarantine invalid records with reason and
lineage, and upsert Silver/Gold idempotently. Advance a checkpoint only after
durable Bronze persistence. Public-source collection may use Python/Polars;
relational normalization, joins and aggregations belong in PostgreSQL when that
is simpler and transactionally appropriate. Dagster OSS is owner-selected for
future asset-centric orchestration, deferred to Phase 03 feasibility. GitHub
Actions is only a scheduled batch execution candidate. Neither is implemented
or validated as a durable production runner. This ETL/ELT split is a target
design; no production pipeline exists.

The initial proposed DAG is `docs/diagrams/pipeline-dag.mmd`. It is a dependency
plan, not an executable workflow. One failed adapter must not block unrelated
sources. Retry classification, backfill, concurrency and dead-letter behavior
must be implemented and tested before claiming recovery.

## AI Engineering boundary

Keep intent routing, deterministic workflows, context assembly/retrieval,
provider/model routing, bounded orchestration, tool execution, MCP adapters,
output validation/verification and response rendering as explicit boundaries.
Use structured career profile facts before broad conversation retrieval.
Combine PostgreSQL full-text and metadata filters first; add semantic retrieval
only after model/privacy/quality/latency evaluation. See
`docs/ai/AI_PLATFORM_ARCHITECTURE.md` and
`docs/diagrams/ai-platform-target.mmd`.

## Documentation and evidence

`docs/data/` defines initial contracts, lineage, quality and retention proposals.
They are not operational guarantees until implemented, tested and approved.
Evaluation strategy lives in `docs/evaluation/`. The repository must keep
planned, locally tested, cloud-tested and production states distinct. Portfolio
claims must link to implementation and measured evidence.

## Failure and cost controls

Bound webhook execution, body/file sizes, tool calls, retries, model output,
concurrency, and provider requests. Use idempotency keys for Telegram updates,
ingestion, tasks, and notifications. Do not retry non-idempotent side effects
blindly. No paid model, overage, upgrade, or payment method may be activated.
Quotas, uptime, regional support, free eligibility, and privacy terms require
revalidation before deployment.

## Evidence status

**Locally tested:** Hono health/readiness/404 Worker and synthetic
`/telegram/webhook` boundary (configuration, timing-safe secret, 64 KiB body
limit, private chat and owner allowlist); local grammY `handleUpdate` with
synthetic bot info/token for `/start`, `/help` and the allowlisted `menu:help`
callback; a local PostgreSQL 16 identity/settings/onboarding and durable
update-claim slice with tenant/cross-user/deletion/lease tests; FastMCP
synthetic in-memory/STDIO/localhost HTTP tests. A local Wrangler smoke covered
health plus synthetic command/callback requests.

**Documented, not integrated:** live Telegram Bot API/webhook delivery,
Cloudflare deployment, provider capabilities, Supabase quotas, queues/schedules.

**Not tested:** actual Telegram webhook provenance/configuration, live grammY
network delivery, production PostgreSQL/Supabase connectivity, non-owner RLS
policies/pooling, private Storage, durable background tasks, model calls,
production FastMCP runtime, Mini App. Local durable update claims and
service-level tenant isolation are tested; they are not production evidence.

**Future:** Telegram Mini App only after bot/core system stabilizes.

## Related decisions

See ADR-001 (MCP runtime, still conditional) and ADR-002 through ADR-010 for
Telegram interface, identity, background work, AI cost controls, parser,
embeddings, database, hybrid MCP boundaries and future Dagster orchestration.
