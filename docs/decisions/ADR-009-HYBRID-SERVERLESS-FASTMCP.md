# ADR-009: Hybrid serverless and FastMCP boundary

- **Status:** Accepted architecture direction; production MCP runtime conditional.
- **Date:** 2026-11-30

## Context

V3 owner decision is Hybrid Serverless + FastMCP. Cloudflare Workers are
TypeScript; FastMCP is Python. The bot MVP must not block on a remote MCP host.
Existing FastMCP tests use synthetic data and local transports; the existing
Worker is a local health/webhook-auth PoC, not a bot.

## Decision

Workers execute webhook handling, authorization, lightweight REST/domain tools
and deterministic workflows. FastMCP remains a real Python server for local/CI
discovery, tools, resources, prompts and authorization testing. Production
FastMCP integration is conditional on a verified zero-cost Python runtime with
authenticated Streamable HTTP and suitable availability.

Tool contracts are versioned JSON Schema (or equivalent) shared across both
surfaces. Avoid duplicate business logic: call an authenticated internal domain
API when cross-runtime access is needed. Do not pretend GitHub Actions is an
always-on MCP server or Workers execute arbitrary Python libraries.

## Consequences

No production MCP runtime selected. Runtime ADR-001 remains open. No arbitrary
SQL/shell/filesystem/unrestricted HTTP tools; authorization is enforced outside
the LLM. Each state-changing tool requires validation, ownership check and
confirmation policy.

Sources: [FastMCP HTTP](https://gofastmcp.com/docs/deployment/http),
[FastMCP auth](https://gofastmcp.com/docs/servers/auth),
[MCP transports](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
