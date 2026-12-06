# Career Intelligence

Telegram-first personal career and technology intelligence platform.

## Current status

**Phase 02 - local/synthetic database/identity implementation complete; architect technical review accepted; owner commit/push authorized; owner final acceptance pending.**
Phase 01 local/synthetic was accepted by owner on 2026-12-06. Phase 02 now has a
local PostgreSQL 16 identity/settings/onboarding slice and durable update claims,
verified by local integration tests and architect technical review. This
repository is not a production bot: there is no live Telegram bot, webhook
delivery, Telegram API call, cloud deployment, production PostgreSQL/RLS,
private object storage or production send/reply. Phase 03+ remains
unauthorized.

Read the [current phase report](docs/review/PHASE_02_V3_REPORT.md),
[requirements](docs/architecture/V3_REQUIREMENTS.md), and
[roadmap](docs/architecture/V3_DEVELOPMENT_ROADMAP.md).

## Problem and project goals

Career Intelligence aims to help an IT professional discover relevant jobs,
understand technology trends, compare opportunities with a verified career
profile, and track applications manually. Telegram is the intended interface;
the core value is a reusable data and AI platform. This repository is still
local/synthetic, not a user-ready product.

## Implemented versus proposed

**Locally present/tested:** Hono Worker health endpoints; a synthetic webhook
boundary that checks configuration, timing-safe secret, 64 KiB body size,
private chat and owner allowlist; a local grammY handler using synthetic bot
info/token for `/start`, `/help` and the allowlisted `menu:help` callback; a
local PostgreSQL 16 identity/settings/onboarding slice; atomic durable update
claims with lease tokens, bounded retries and recovery; tenant-scoped reads,
writes and cascade deletion; a local FastMCP proof of concept. See the Phase 02
report for actual test evidence and limitations.

**Proposed, not implemented:** live grammY/Telegram webhook delivery, cloud
deployment, a production PostgreSQL/Supabase binding with pooling and RLS
policies, private object storage, permitted source adapters,
Bronze/Silver/Gold pipeline, durable background tasks, CV parsing, matching,
embeddings, AI provider routing, production MCP hosting, notifications and
dashboards. The local Phase 02 subset is not a production database or tenant
isolation claim. Target views are in [`docs/diagrams/`](docs/diagrams/); the
implemented local Phase 02 schema is separately labeled.

## Architecture

The proposed architecture separates Telegram interaction from the Data
Engineering and AI Engineering platforms. See
[`V3 system architecture`](docs/architecture/V3_SYSTEM_ARCHITECTURE.md),
[`development roadmap`](docs/architecture/V3_DEVELOPMENT_ROADMAP.md), and
editable proposed Mermaid/DBML sources under `docs/diagrams/`. The
[`Phase 02 local schema`](docs/diagrams/phase02-local-data-model.dbml) is
labeled as implemented-local; the other diagrams are not deployed-state
diagrams.

## Data Engineering

The target data platform proposes incremental, lineage-preserving ingestion
with Bronze/Silver/Gold layers, idempotent writes, source-specific checkpoints,
quality gates and quarantine. Initial contracts, lineage, data quality,
retention and runbook documents are under `docs/data/`. No production pipeline
or observed data-quality/throughput metric exists yet.

## AI Engineering

The target AI platform prefers deterministic workflows, scoped retrieval,
bounded tools, validated outputs and free-only model routing. Provider,
embedding and production MCP feasibility remain unresolved. See
[`AI platform architecture`](docs/ai/AI_PLATFORM_ARCHITECTURE.md) and
[`evaluation strategy`](docs/evaluation/EVALUATION_STRATEGY.md); no
benchmark result is available.

## Technology stack and database

Existing local components use TypeScript, Hono, grammY, Vitest, Python and
FastMCP. A local PostgreSQL 16 migration for the Phase 02 identity/settings/
update-claim subset is in [`db/migrations`](db/migrations). The broader data
model and the proposed Supabase PostgreSQL/private Storage target remain
provisional; no Supabase migration, production RLS policy or Storage access has
been verified. Free-tier availability does not establish uptime or zero-cost
production operation.

## Local development

Local Worker commands:

```powershell
npm run worker:dev
npm run worker:test
npm run worker:test:pg
npm run db:typecheck
```

`worker:test` exercises the local Hono Worker, including its synthetic grammY
command/callback handler. `worker:test:pg` runs the PostgreSQL integration file
against the local database described in [`db/README.md`](db/README.md). These
commands do not start long polling or contact Telegram; the injected grammY
client fetch fails closed. `wrangler dev` has no database binding in Phase 02,
so a valid webhook request returns `503 DATABASE_NOT_CONFIGURED` unless a local
`PHASE02_STORE` is injected by a test or harness.

## Tests and benchmarks

Run `npm run worker:test` from the repository root, or `npm test` and
`npm run typecheck` from `apps/worker/`. `worker:test` is the unit-only suite:
**52/52 tests in 3 files**, with the PostgreSQL file explicitly excluded. The
separate `npm run worker:test:pg` passed **17/17 PostgreSQL tests** (11
integration + 6 safety) on the dedicated local PostgreSQL 16.15 container.
`npm run db:typecheck` also passes. Do not treat `worker:test` as a combined
unit-and-PostgreSQL run. FastMCP local tests are in
`services/mcp_server_poc/test_server.py`; the Phase 01 local run passed 11/11 in
33.09s using the pinned `uv` environment with `fastmcp==4.2.6`. These are
local/synthetic tests, not cloud integration or production MCP evidence. No
pipeline, retrieval, matching, model, load or production benchmark has been run.

## Deployment

No production deployment instructions are provided because cloud deployment
is not authorized in Phase 01 or Phase 02. The Worker PoC README documents
manual deployment prerequisites only; those steps are not authorization to
deploy.
Proposed deployment and free-tier limitations are documented in
[`CLOUDFLARE_FEASIBILITY`](docs/research/CLOUDFLARE_FEASIBILITY.md),
[`COST_FEASIBILITY`](docs/research/COST_FEASIBILITY.md), and
[`deployment diagram`](docs/diagrams/deployment-target.mmd).

## Scope and safety

- No paid service, cloud provisioning, billing activation, or production secret
  is authorized by the current phase.
- Do not commit bot tokens, provider keys, private CVs, conversations, or
  production data.
- No employer communications, automated applications, Gmail, or calendar
  integration are in scope.
- Phase 01 and Phase 02 are limited to owner-approved local/synthetic work.
  The Phase 02 local implementation has architect technical review accepted and
  owner commit/push authorization; owner final acceptance remains pending and
  Phase 03+ remain gated. Cloud deployment/provisioning, real CVs/production
  data and paid services require separate approval.
- Telegram bot chats are not end-to-end encrypted. Do not use real CVs or
  production data in the current proof of concept.

## Cost and limitations

The project enforces no additional spend, paid fallback, billing activation or
payment method. Free quotas can change, pause, or be exhausted; uninterrupted
cloud operation and AI availability are not guaranteed. Production task
execution, database authorization/pooling/RLS/backups, private object storage,
document processing and FastMCP hosting are not verified.

## Roadmap and portfolio

The gated roadmap is in [`V3_DEVELOPMENT_ROADMAP.md`](docs/architecture/V3_DEVELOPMENT_ROADMAP.md).
Evidence-bounded Data Engineer and AI Engineer portfolio drafts are in
`docs/portfolio/`; they distinguish completed local evidence from planned work
and contain no fabricated accomplishments.
