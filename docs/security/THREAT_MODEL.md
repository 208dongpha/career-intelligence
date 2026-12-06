# Career Intelligence V3 initial threat model

**Status:** Initial design plus Phase 02 local/synthetic evidence. It is not a
production security review or a claim that production mitigations are active.
Scope is the proposed Telegram-first service and its local POCs. The local
PostgreSQL tests cover identity mapping, tenant-scoped settings, cascade
deletion and update-claim fencing; they do not cover cloud configuration,
pooling, production RLS, private Storage or live Telegram delivery.

## Assets and trust boundaries

**Assets:** Telegram bot token/webhook secret; cloud and database credentials;
Telegram-to-internal-user mapping; private CVs and profile facts; tracker and
memory; source/API credentials; pipeline checkpoints and data integrity;
provider requests; MCP tool capabilities; CI/repository integrity.

**Boundaries:** (1) Telegram Internet → Worker; (2) public source/document/
repository content → parsers and AI context; (3) Worker/domain service → DB and
private object storage; (4) application → model provider; (5) MCP client →
FastMCP/tools; (6) public Git repository/CI runner → deployment credentials and
artifacts; (7) background queue/worker → persisted state.

All external updates, documents, source records, repository contents, model
outputs and tool results are untrusted. Authentication does not replace
resource-level authorization. Model instructions are not a security boundary.

## Threat register

| ID / threat | Abuse case and impact | Required mitigation (design) | Required tests / phase gate |
|---|---|---|---|
| T-01 Telegram webhook spoofing | Attacker posts forged updates or guesses/reuses a leaked webhook URL; unauthorized commands or resource access. | Validate Telegram `secret_token` header before parsing; fail closed if secret unset; HTTPS only; bound body and allowed update shape; rotate secret after exposure; avoid claiming the header is a Telegram cryptographic signature. | Missing/wrong secret, malformed update, size limit, configuration failure; Phase 01. |
| T-02 Owner allowlist bypass | Unauthorized Telegram user, group, channel, or mismatched sender/chat reaches personal workflows. | Restrict private chats; derive numeric `from.id` only from validated update; exact server-side owner allowlist; reject mismatched chat/sender; never trust username or model-provided identity. | Unlisted owner, group/channel, missing sender, chat mismatch and allowlist parser cases; Phase 01. |
| T-03 Telegram update replay/duplication | Replayed or retried `update_id` repeats a side effect, duplicate task or notification. | Durable idempotency key with uniqueness; record update before side effects; define ordering/retention; only acknowledge after the accepted work is durably recorded. Local Phase 02 uses a unique bot/owner/update key, processing/completed/failed state, lease token and bounded retries. | Local duplicate, concurrency, restart, lease-recovery, stale-token and failed-claim tests pass; no exactly-once or production recovery claim. |
| T-04 Unauthorized access / IDOR | Authenticated user or tool caller guesses another user's record ID. | Central service authorization on every read/write; derive tenant ID server-side; ownership-aware queries/constraints; least privilege and generic denial. | Phase 02 local settings/onboarding reads, writes and deletion deny a second synthetic identity; every later resource family still needs the same negative test. |
| T-05 Supabase service-role bypass | Compromised Worker/service key bypasses RLS and reads/changes all rows. | Keep service role server-only; never expose to client/model/logs; minimize key scope and access paths; backend authorization remains mandatory; evaluate narrow DB roles/functions and trusted identity propagation before multi-user use; rotate on exposure. | Phase 02 local review: RLS is enabled with no policies but the local `postgres` table owner bypasses it; backend ownership checks are the tested boundary. No service-role key, non-owner role, pooled connection or production RLS test exists. |
| T-06 Cross-user data leakage | Incorrect query, cache key, vector search, task, error or shared response mixes tenant records. | Apply tenant filters before retrieval; ownership check at data/service boundary; tenant-scope cache/vector/task keys; no global cache of private results; minimize logs. | Phase 02 local two-user settings/onboarding/deletion canary passes; retrieval, cache, tasks, errors and later resources remain untested. |
| T-07 Private CV exposure/storage abuse | Unauthorized object access, public bucket, guessed key, excessive retention or derived-data residue exposes sensitive career data. | Consent and minimization; private bucket; opaque object IDs; authorization on download; size/type/signature validation; encryption/access controls; retention/deletion across object, parsed fields, vectors, cache and backups; no raw CV in logs. | Anonymous/other-user access denial; malformed/oversize files; end-to-end deletion/backup limitations; Phase 05, deployment confirmation Phase 11. |
| T-08 Public repository / CI secret exposure | Token committed, printed in logs, placed in fixtures/artifact, or leaked through workflow permissions/action. | Secret manager only; no secrets in repository or review ZIP; minimum workflow permissions; pin/review actions; mask logs; scan staged tree/history; restrict artifacts and environment access; rotate exposed credentials. | Gitleaks scan, workflow lint, synthetic secret canary, log/artifact review; continuously, before release. |
| T-09 AI provider privacy | CV/profile or private conversation sent to provider with incompatible training/retention terms; cost/quota unexpectedly activated. | Exact provider/model allowlist; review current privacy/retention terms; explicit informed consent before sensitive content; redact/minimize; enforce free-only budgets and no paid fallback; stop if billing state is uncertain. | Mock routing tests, forbidden model/budget tests, provider-term/account review before any call; Phase 06. |
| T-10 Prompt injection / untrusted content | Job post, repository, paper, CV or tool output instructs agent to reveal data, invoke tools or bypass policy. | Treat all retrieved content as data; isolate instructions; no secrets or other-tenant data in context; allowlisted tools with schema validation and code-side authorization; bounded steps/tokens; source-grounded output checks; human confirmation for sensitive writes. | Indirect/direct injection corpus; data exfiltration and tool-escalation denial; Phase 06/07 and Phase 10 evaluation. |
| T-11 MCP authorization failure | MCP tool/resource call bypasses owner checks, over-scopes token, leaks private resource, or executes unsafe capability. | AuthN and per-resource authZ; verify issuer/audience/scope; bind subject to server-derived internal user; least-privilege tools; typed arguments; no arbitrary SQL/shell/filesystem/unrestricted fetch; bounded result/error. | Initialize/discovery/call, missing/invalid/expired token, wrong scope/owner, malformed arguments and cross-user tests; Phase 07. |
| T-12 SSRF | User-supplied URL, redirect, imported repo link or source metadata targets loopback, private services, cloud metadata or an internal control plane. | Prefer reviewed source adapters over arbitrary URL fetch; allowlist scheme/host; resolve and reject all private/reserved IPv4/IPv6 addresses; block redirects or revalidate each hop; egress controls/timeouts/response limits; account for DNS rebinding. | URL parser, redirect, DNS rebinding/private IP and IPv6 test matrix; before any URL-fetch feature, Phase 03/05/07 as applicable. |
| T-13 Malicious document processing | Crafted PDF/DOCX triggers parser exploit, decompression bomb, path traversal, macro execution or resource exhaustion. | Isolated parser with no shell/network; reject macros/unsupported types; verify content/signature, enforce bytes/pages/expanded-size/time/memory limits; keep parser patched; malware scanning only if feasible; no automatic code execution; quarantine failures. | Synthetic malformed/polyglot/oversize/archive-bomb corpus and resource limits in isolated runtime; Phase 05 before accepting real CVs. |
| T-14 Public source poisoning / lineage tampering | Malicious or changed source response creates false items, corrupt checkpoint, or pollutes matching/radar. | Versioned schemas, source allowlist/terms, content hashes, durable Bronze-before-checkpoint, validation/quarantine, source provenance, bounded retries and idempotent upsert. | Contract/schema drift, duplicate, malformed payload, source outage, partial write/checkpoint recovery; Phase 03/04. |
| T-15 Queue/task abuse or replay | Repeated enqueue, forged task, duplicate delivery or unbounded retries causes cost, data corruption or denial of service. | Authenticated enqueue; owner/idempotency checks; quotas and max attempts; leases/dead-letter policy; bounded payload; no sensitive content in queue messages; validate execution before depending on it. | Duplicate, poison message, retry cap, lease expiry, failure recovery and cost ceiling; Phase 03 before first long-running feature, again Phase 09. |
| T-16 Availability and cost exhaustion | Public traffic, recursive agent, oversized request, provider loop or free-tier exhaustion makes service unavailable or incurs prohibited charges. | Body/tool/token/time/concurrency limits; rate limiting; circuit breaker; no paid fallback; billing disabled; safe deterministic degradation; queue backpressure; alert/owner status. | Load/abuse and quota exhaustion tests; account billing verification before provisioning; Phase 06/10/11. |

## Phase assignment and status

Controls are proposed unless independently evidenced in
`PHASE_01_V3_REPORT.md` or `PHASE_02_V3_REPORT.md`. Phase 01 owns the Telegram
edge/allowlist/replay contract; Phase 02 owns persistent identity, tenant
isolation and local claim recovery; Phase 03/04
own source ingestion and execution; Phase 05 owns document threats; Phase 06/07
own provider and agent/MCP controls; Phase 09 owns durable notifications;
Phase 10 performs integrated security testing; Phase 11 validates deployment
configuration and operations. See
`../review/PHASE_01_BLOCKERS.md`.

**Known local evidence:** the Worker synthetic tests cover exact header
equality, private-chat filtering, numeric sender/chat shape and allowlist
behavior. Phase 02 PostgreSQL integration tests cover bot-scoped identity,
tenant-scoped settings/onboarding, cross-user denial, cascade deletion,
concurrent claims, lease recovery, stale-token rejection and duplicate
completion. They do not verify Telegram provenance, constant-time comparison in
the Cloudflare runtime, rate limits, production database roles/pooling/RLS,
backup deletion or private Storage. FastMCP tests use synthetic local
credentials/data; they do not verify production identity, tenant isolation or
hosting.

**Residual risk:** no production threat-model review, cloud configuration,
database policy, object-storage policy or document parser has been tested. This
artifact must be revisited when data flows or trust boundaries change.
