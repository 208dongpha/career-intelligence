# ADR-001: MCP runtime strategy

- **Status:** Proposed / unresolved; V3 keeps FastMCP as approved architecture component, but production runtime remains conditional.
- **Date:** 2026-11-30

> **V3 update (2026-11-30):** Telegram-first Worker-native domain tools may serve
> the bot without blocking on a remote Python MCP runtime. FastMCP remains a
> local/CI reference until an authenticated, durable, zero-additional-cost
> Python runtime is verified. This update does not select a production host.

## Context

The API target is TypeScript on Cloudflare Workers, while FastMCP is Python. A Python server must be independently reachable for interactive MCP use, authenticated, and remain within a verified zero-cost plan. No cloud account, credentials, or MCP endpoint was provisioned or tested in this phase.

FastMCP currently installs and imports at version 4.2.6 under Python 3.12.14 via `uv`. The installed package version is an observed package-index result, not a compatibility promise for production. Official FastMCP docs support Streamable HTTP and auth providers; server auth defaults to none, so it must be configured deliberately.

## Candidates

| Option | Evidence and fit | Risks / status |
|---|---|---|
| A — Remote FastMCP Python server | Native FastMCP Streamable HTTP support and bearer/JWT/OAuth auth patterns documented. PythonAnywhere advertises a free WSGI web app, but its official information does not establish ASGI/FastMCP transport compatibility, uptime/SLA, or MCP authentication suitability. | **Not verified feasible.** Candidate providers require proof of ASGI/Streamable HTTP, HTTPS, durable availability, token audience/identity mapping, quotas, and inactivity behavior. Do not deploy. |
| B — MCP-compatible TypeScript Worker; FastMCP local/reference | A minimal Hono TypeScript Worker has local health/readiness/404 responses, a synthetic Telegram webhook boundary, and local grammY `/start`, `/help` and allowlisted `menu:help` callback routing. 34 Vitest tests and ordinary `tsc --noEmit` pass locally (Phase 01 evidence, 2026-12-05; local Wrangler smoke also passed). The earlier 13-test result was historical boundary-only evidence. | This is **not an MCP server**: no MCP SDK, transport, authentication, tools/resources/prompts, or protocol compatibility was tested. A production substitution for FastMCP requires owner approval. |
| C — Internal tool adapter plus FastMCP reference server | Keeps domain operations in application code, uses local FastMCP for interoperability tests, avoids an always-on Python MCP service. | Does not provide a remotely reachable FastMCP server to external clients. Likely best no-cost personal fallback, but changes production MCP strategy; owner approval required. |

## V3 recommendation

Do not select Option A based on current evidence. Keep the production-runtime
decision **open**. Implementing Phase 01's Telegram foundation does not require
a production MCP endpoint. Test a provider-specific remote prototype only after
validating a free runtime and receiving owner approval. Do not silently replace
FastMCP with a Worker-native MCP implementation or claim local tests prove
production readiness.

## Local PoC results

See `services/mcp_server_poc/test_server.py` and
`apps/worker/test/index.test.ts`. FastMCP local transport tests exercise
synthetic authentication/authorization behavior; they do not validate a
production identity provider or remote deployment. The current local FastMCP
run passed 11/11 in 33.09s using the pinned `uv` environment with
`fastmcp==4.2.6`; this is local/synthetic evidence, not production MCP
deployment or runtime compatibility. The Hono Worker tests cover HTTP health/404
behavior, the synthetic Telegram
webhook boundary, and local grammY command/callback routing; they are not MCP
evidence. The current Worker suite is 34 tests (Phase 01 report, 2026-12-05);
the earlier 13-test count was historical boundary-only evidence.

## Sources

- [MCP transports (2025-11-25)](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)
- [FastMCP HTTP deployment](https://gofastmcp.com/docs/deployment/http)
- [FastMCP authentication](https://gofastmcp.com/docs/servers/auth)
- [FastMCP authorization](https://gofastmcp.com/docs/servers/authorization)
- [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- [PythonAnywhere free account](https://blog.pythonanywhere.com/206)

See also [V3 system architecture](../architecture/V3_SYSTEM_ARCHITECTURE.md)
and ADR-009 for the hybrid tool boundary.
