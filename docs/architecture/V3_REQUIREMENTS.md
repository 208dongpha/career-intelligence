# Career Intelligence V3 — requirements

**Status:** Approved direction; detailed product defaults remain provisional.

**Phase:** Phase 01 local/synthetic accepted; Phase 02 local/synthetic
database/identity implementation has architect technical review accepted and
owner commit/push authorization; owner final acceptance pending; later phases
gated.

## Product

Telegram-first personal career and technology intelligence assistant for
Vietnamese/English IT professionals. Primary role targets: AI Engineer, Data
Engineer, LLM/Agent Engineer, and MLOps Engineer; support configurable IT roles,
seniority and locations. Personal owner-only access first; data model must allow
future tenant isolation without public registration.

Capabilities progress from job discovery/search and a technology radar to
consented CV/profile extraction, explainable hybrid job matching, on-demand
repository/paper analysis, interview preparation, manual application tracking,
learning recommendations, memory and notifications. Advanced research and
Mini App features are deferred until core flows are stable.

## Hard constraints

- Zero additional financial cost: no paid hosting/API, billing activation,
  overage, purchase, or paid fallback. Free tiers are subject to change and
  exhaustion.
- Cloud-first operation; the owner's laptop is not a production runtime.
- Telegram Bot API, grammY, TypeScript, Cloudflare Workers/Hono, Python data
  processing, Polars, Dagster OSS, Supabase PostgreSQL/pgvector, FastMCP, and
  GitHub Actions remain the intended target stack. Dagster is selected for
  future asset-centric orchestration, with feasibility/implementation deferred
  to Phase 03. GitHub Actions is only a scheduled batch execution candidate,
  subject to feasibility validation. No compatibility or free-tier feasibility
  is implied by this target selection.
- No email/Gmail, Google Calendar, employer
  communication, automated applications, or external interview scheduling.
- User manually updates application status and supplies interview dates.
- Never scrape around authentication/CAPTCHA/anti-bot restrictions or execute
  untrusted repository code.

## Telegram UX

Commands, inline keyboards and bounded natural-language interaction; private
chat only; bilingual UI. Proposed command list and onboarding are in the V3
project brief. `/email` and all email capabilities are forbidden. Allow skipped,
resumable onboarding. Never make a Mini App part of the initial bot foundation.

## Jobs and radar

Use source adapters only after per-source permission, terms, rates, privacy and
retention are verified. Preserve source URL and provenance; do not fabricate
listings. Favor documented APIs/RSS and user-submitted links. Desired collection
interval is 30 minutes but is not an SLA. Radar defaults (20 items/day, two
digests/day) are design targets only; validate quotas and usefulness first.

## Data Engineering platform

Treat ingestion/processing/data products as a reusable subsystem, not bot
handlers. Proposed Bronze/Silver/Gold semantics, ETL/ELT boundaries, pipeline
tasks, data contracts, quality checks, lineage, retention and runbook are
specified in `docs/data/` and `docs/diagrams/`. Requirements for future
implementations: incremental/idempotent work, source-specific checkpoints,
retry/backoff, provenance/content hashes, quarantine with failure reason,
independent source failure, durable persistence before checkpoint advancement,
  reprocessing/backfill and run/task metrics. Python/Polars handle
  source-specific ingestion and appropriate transforms; PostgreSQL handles
  relational transforms where suitable. Dagster OSS is the owner-selected
  future orchestration framework, not installed or validated.
  Phase 03 must evaluate persistent metadata storage, partitions, backfills,
  local UI, cloud execution and zero-cost feasibility. GitHub Actions scheduling
  is not assumed reliable.

Quality checks must define dataset/rule, severity, threshold, records evaluated,
pass/fail counts, failure ratio and action. Blocking gates stop invalid downstream
publication; warnings remain visible and persisted. At present, no V3 source
pipeline, quality result or operational metric has been implemented.

## Matching

Deterministic plus semantic scoring; never use an LLM on every CV/job pair.
Proposed initial score:

```text
0.40 technical skills + 0.25 experience + 0.20 semantic similarity
+ 0.10 preferences + 0.05 education
```

This is a research baseline, not an approved calibrated score. Show components,
matched/missing skills, mandatory criteria, uncertainty and cited CV/JD evidence.
Missing evidence is not a match. Qualification score and personalized ordering
remain separate; score is not hiring probability.

## Agent and MCP

One primary hybrid orchestrator. Use deterministic handlers when suitable;
otherwise bounded planning, typed allowlisted tools, ownership checks outside
the LLM, source grounding, result verification, and explicit limits on tool
calls, retries, time, context and tokens. No hidden reasoning display. MCP tools
share versioned JSON Schema contracts with domain services. No arbitrary SQL,
shell, filesystem, or unrestricted HTTP tools. State-changing operations require
confirmation as appropriate.

AI platform boundaries include intent classification, deterministic workflow
selection, context/retrieval, memory, model routing, bounded orchestration, tool
execution, MCP, output verification, response generation and evaluation.
Structured outputs are validated; prompt/model/algorithm versions and non-sensitive
execution metadata are recorded. Deterministic matching and workflows are
preferred where they meet the need. No current AI provider, production agent or
retrieval pipeline is selected or deployed.

## Privacy and security requirements

Authenticate Telegram webhook with its secret token; owner allowlist; reject
groups; map numeric Telegram ID to internal UUID; validate ownership on every
private operation; deduplicate updates; rate-limit. Validate input and files;
private storage; SSRF defenses; least privilege; secret management; audit
metadata only; injection defense; retention/deletion; no raw sensitive data in
logs. External pages, JDs, repos, papers and model/tool output are untrusted.
Disclose that Telegram bots are not end-to-end encrypted. Threat model and
production security review required before deployment.

## Cost, availability and degradation

At runtime, call only allowlisted free models/providers; never automatic paid
fallback. Hard request/token budgets, bounded retries, cache and circuit
breakers. On quota exhaustion, use cached/deterministic alternatives or explain
unavailability. Do not claim always-on availability when a free database may
pause or scheduled execution may be delayed. Cost/quotas must be rechecked before
provisioning.

## Acceptance framework

Targets from the project brief (e.g. Precision@10 >=85%, Recall@20 >=80%,
NDCG@10 >=0.85, zero unauthorized actions/data leaks) are evaluation targets,
not achieved measurements. Synthetic labeled data and methodology must be
versioned; report actual outcomes and negative results. Tests must cover
authorization, idempotency, data isolation, free-only routing, injection,
matching, task recovery, notification deduplication and deletion before the
corresponding features are accepted.

Evaluation must compare documented baselines, pin datasets/configs/model/prompt
versions, report denominators and negative results, and separate protocol
overhead from model behavior. Data Engineering and AI Engineering benchmark
dimensions are listed in `docs/evaluation/EVALUATION_STRATEGY.md`. Target metrics
remain targets, not observed results.

## Out of scope

Paid service; public signup/billing; employer
messaging; automated applications; email and calendar; arbitrary web scraping;
unbounded agents; executing external code; Mini App during bot foundation.

## Phase gates

Phase 01 local/synthetic is accepted. Phase 02 local/synthetic database/identity
implementation has architect technical review accepted and owner commit/push
authorization: local PostgreSQL identity, settings/onboarding, tenant-scoped
access, cascade deletion and durable update claims were tested. Owner final
acceptance remains pending. Production Supabase/cloud PostgreSQL, RLS policies,
pooling, backup and private Storage remain unverified. Later phases follow
`V3_DEVELOPMENT_ROADMAP.md`; no listed requirement alone authorizes
implementation. Cloud deployment/provisioning, billing, real CVs/production data
and later-phase capabilities require separate approval.

Unresolved items and their required phase gates are tracked in
`../review/PHASE_01_BLOCKERS.md`. A dependency must be resolved no later than
the phase that first needs it; durable background execution must be validated
before any long-running feature depends on it. Cloud account eligibility and
billing controls must be checked before any provisioning in any phase.
