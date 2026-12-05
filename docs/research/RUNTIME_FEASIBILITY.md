# V3 runtime feasibility

**Checked:** 2026-11-30. Local-only evidence and target/runtime gaps are
separated below. No cloud runtime was deployed.

| Runtime/workload | Evidence | Status |
|---|---|---|
| TypeScript/Hono Worker HTTP | Existing local health/readiness/404 and synthetic Telegram webhook auth/allowlist tests plus typecheck pass. | Local tested; no real Telegram API, cloud, quota or production auth test. |
| grammY on Workers | grammY 1.48.0 local handler runs through Hono `bot.handleUpdate` with synthetic bot info/token; `/start`, `/help`, allowlisted `menu:help` callback and unsupported cases are tested with injected API fetch failing closed. | Local synthetic only; no live Telegram API/network, Workers deployment, durable idempotency or production adapter. |
| FastMCP/Python | FastMCP 4.2.6 locally on Python 3.12.14 via `uv`; 11 tests across in-memory, stdio and localhost authenticated Streamable HTTP with synthetic JWT. | Local tested only; no public endpoint, production IdP, cloud host, uptime or cost proof. |
| Python data pipeline | Existing machine has Python; no scheduled pipeline runner was executed against sources. | Local environment only; GitHub Actions best-effort candidate. |
| Document parsing | Synthetic PDF/DOCX extraction smoke described in `CV_PROCESSING_FEASIBILITY.md`. | Local smoke, no cloud parser, OCR, threat or throughput validation. |
| Embeddings | No suitable bi-encoder was cached or run. | Not run. |
| Durable tasks | No queue or durable runner implementation/test. | Blocked for long work; Queues candidate only. |
| Database | No application schema or live connection has been tested. | Supabase connectivity/RLS unverified. |

**Phase 01 update (2026-12-05):** the local Hono + grammY `handleUpdate` path
and synthetic command/callback handlers were verified in the Worker test suite
and a local Wrangler smoke. No live Telegram token, webhook delivery, Workers
deployment, durable idempotency or production send/reply was tested.

## Production runtime boundary

The project should not require the owner laptop. Cloudflare Worker is a candidate
for interactive TypeScript work; Python jobs require a separately verified
runtime. GitHub Actions does not provide an always-on MCP endpoint. No evidence
currently proves a free authenticated Streamable HTTP Python service. FastMCP
remains local/reference until ADR-001 is revisited with an eligible runtime and
owner approval.

Sources: [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/),
[FastMCP HTTP deployment](https://gofastmcp.com/docs/deployment/http),
[GitHub scheduled workflows](https://docs.github.com/en/actions/using-workflows/events-that-trigger-workflows#schedule).
