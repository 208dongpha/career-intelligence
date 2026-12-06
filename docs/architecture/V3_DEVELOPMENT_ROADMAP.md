# Career Intelligence V3 — development roadmap

**Status:** Phase 01 local/synthetic accepted by owner; Phase 02 local/synthetic
database/identity implementation complete with architect technical review
accepted and owner commit/push authorization; owner final acceptance remains
pending. Later phases and cloud/provision/deploy are not authorized.

| Phase | Scope | Exit evidence |
|---|---|---|
| 00 — research/feasibility | Target architecture/data model, proposed diagrams, official-source feasibility, ADRs, local/synthetic PoCs and evaluation strategy. | Research artifacts distinguish proposed design from local evidence; no cloud or production claims. |
| 01 — repository and Telegram foundation | Monorepo foundation, Hono + grammY webhook, private-chat policy, secret-token and owner checks, command/menu routing, local development, tests; local/synthetic only. | Synthetic webhook tests, auth/allowlist and idempotency-design coverage; no live bot token required for local tests; owner accepted 2026-12-06; cloud/deploy requires separate approval. |
| 02 - database and identity | Local/synthetic database/identity design and implementation; migrations, internal user mapping, preferences/onboarding, private storage plan, ownership enforcement; no cloud/provision/deploy or real data. | Local PostgreSQL 16 integration, migration replay, cross-user denial, cascade deletion, durable claim/recovery and RLS/service-role threat review executed; architect technical review accepted; owner commit/push authorized; owner final acceptance pending; production RLS/pooling/Storage remain unverified; no cloud claim. |
| 03 — job pipeline and orchestration feasibility | Dagster OSS feasibility (persistent metadata, partitions, backfills, UI, cloud execution and zero-cost constraints); GitHub Actions schedule validation; Python/Polars pipeline foundation; first authorized job source; incremental Bronze/Silver/Gold, dedup and quality checks. | Dagster decision feasibility record; source-specific permissions; account/billing eligibility checked before any approved provisioning; deterministic/idempotent tests, lineage, quality and pipeline status. Do not install Dagster before Phase 03 approval. |
| 04 — technology radar | Verified sources, classification/dedup, ranking and digest preparation. | Source terms recorded, synthetic relevance evaluation, dedup and attribution tests. |
| 05 — CV and matching | Consented upload, extraction/user verification, versions, embeddings if justified, hybrid matching/explanation. | Parser security and supported-file contract, human-reviewed extraction benchmark, matching evaluation and deletion tests. |
| 06 — AI gateway and memory | Free-only provider adapter, quotas/circuit-breaker, cache, usage, user-visible memory controls. | Free-only routing tests, provider terms reviewed, no paid fallback, privacy/injection evaluation. |
| 07 — FastMCP and agentic AI | Shared contracts, bounded orchestrator, FastMCP tools/resources/prompts, authz, repo/paper analysis. | Contract/interoperability/security tests; production MCP only if runtime approved and verified. |
| 08 — interview and manual tracker | User-maintained statuses/dates, interview prep and session history, learning features. | Ownership, manual-entry, no external employer/calendar action tests. |
| 09 — automation and notifications | Verified durable runner, outbox, scheduling, digests, reminders, quiet hours, retry/dedup. | Actual runner recovery/retry test; no schedule or exact-once claims unsupported by evidence. |
| 10 — security/testing/research evaluation | Threat model, integration/E2E/security/performance, matching/agent/MCP evaluation and ablations. | Measured results, limitations, no unresolved critical/high issue. |
| 11 — production deployment | Only verified zero-cost configuration, backup/recovery, monitoring and acceptance. | Explicit owner approval, spend guards, operational runbook, user acceptance. |

Security and focused tests are required throughout, not deferred to Phase 10.
Mini App, invite-only multi-user access, BYOK and advanced research are future
work after core stability. Phase 01 local/synthetic is accepted; Phase 02
local/synthetic database/identity implementation has architect technical review
accepted and owner commit/push authorization, with owner final acceptance
pending. Later phases are not authorized.

Resolve dependencies before their first consumer: Phase 03 must settle a
permitted source and viable background execution for batch ingestion before
activating ingestion; Phase 05 must validate document-processing execution
before accepting CVs; Phase 09 must validate durable execution and outbox
delivery before enabling notifications. Cloud account eligibility and billing
controls are prerequisites for any actual provisioning, independent of phase.
Phase 01 and Phase 02 remain local/synthetic and do not authorize cloud
deployment. The full blocker-to-phase mapping is in
`../review/PHASE_01_BLOCKERS.md`.

## Cross-phase engineering evidence

Each phase updates only relevant Mermaid sources and data/AI contracts, and
records actual tests, DQ results, operational metrics, evaluation outcomes and
technical debt. A source file alone is not completion evidence. Data Engineering
and AI Engineering portfolio documents are authored progressively from verified
implementation and benchmark evidence; planned capabilities are never
presented as accomplishments.
