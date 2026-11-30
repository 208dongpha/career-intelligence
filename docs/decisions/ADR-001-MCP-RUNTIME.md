# ADR-001: MCP runtime strategy

- **Status:** Proposed; owner decision required before selecting a production strategy.
- **Date:** 2026-11-30

## Context

The API target is TypeScript on Cloudflare Workers, while FastMCP is Python. A Python server must be independently reachable for interactive MCP use, authenticated, and remain within a verified zero-cost plan. No cloud account, credentials, or MCP endpoint was provisioned or tested in this phase.

FastMCP currently installs and imports at version 4.2.6 under Python 3.12.14 via `uv`. The installed package version is an observed package-index result, not a compatibility promise for production. Official FastMCP docs support Streamable HTTP and auth providers; server auth defaults to none, so it must be configured deliberately.

## Candidates

| Option | Evidence and fit | Risks / status |
|---|---|---|
| A — Remote FastMCP Python server | Native FastMCP Streamable HTTP support and bearer/JWT/OAuth auth patterns documented. PythonAnywhere advertises a free WSGI web app, but its official information does not establish ASGI/FastMCP transport compatibility, uptime/SLA, or MCP authentication suitability. | **Not verified feasible.** Candidate providers require proof of ASGI/Streamable HTTP, HTTPS, durable availability, token audience/identity mapping, quotas, and inactivity behavior. Do not deploy. |
| B — MCP-compatible TypeScript Worker; FastMCP local/reference | Workers are TypeScript-compatible and offer a free tier, but a compatible SDK/transport/auth implementation and Worker-specific runtime compatibility have not been tested. | A production substitution for FastMCP requires owner approval. No guarantee of parity or that an SDK supports required server features on Workers. |
| C — Internal tool adapter plus FastMCP reference server | Keeps domain operations in application code, uses local FastMCP for interoperability tests, avoids an always-on Python MCP service. | Does not provide a remotely reachable FastMCP server to external clients. Likely best no-cost personal fallback, but changes production MCP strategy; owner approval required. |

## Recommendation

Do not select Option A based on current evidence. Keep the decision **open**. Test a provider-specific remote prototype only after validating an authorized free runtime and receiving owner approval. If no provider meets all runtime, auth, availability, and cost constraints, present Options B and C to the owner; do not silently substitute.

## Local PoC results

See `services/mcp_server_poc/` and `docs/review/PHASE_00_REPORT.md`. The local in-memory client/server validates tool, resource, prompt, and structured response behavior only. The synthetic owner-claim check is not a remote transport authentication test.

## Sources

- [MCP transports (2025-11-25)](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)
- [FastMCP HTTP deployment](https://gofastmcp.com/docs/deployment/http)
- [FastMCP authentication](https://gofastmcp.com/docs/servers/auth)
- [FastMCP authorization](https://gofastmcp.com/docs/servers/authorization)
- [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- [PythonAnywhere free account](https://blog.pythonanywhere.com/206)
