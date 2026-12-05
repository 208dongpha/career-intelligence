# AI Engineer portfolio — Career Intelligence V3

**Status: Initial project description, not a claim of completed AI features.**

## Problem and target

Design explainable career matching and source-grounded technology intelligence
with deterministic workflows first, optional hybrid retrieval, bounded agent
execution and a genuine FastMCP integration surface.

## Verified evidence to date

- Existing FastMCP PoC is a real local implementation with synthetic tools,
  resources, prompts and auth tests in `services/mcp_server_poc/test_server.py`.
- Worker webhook feasibility checks are local synthetic auth/allowlist checks,
  not an LLM agent or Telegram integration.
- No V3 provider calls, embeddings, retrieval benchmark, matching model,
  production agent or production MCP host were run.

## Architecture and trade-offs

See `docs/ai/AI_PLATFORM_ARCHITECTURE.md`,
`docs/diagrams/ai-platform-target.mmd`, ADR-001 and ADR-005–009. Proposed
retrieval begins with metadata and PostgreSQL full-text search. Embeddings,
reranking and model orchestration require measured benefit, privacy approval
and a verified free-only runtime.

## Evaluation and limitations

`docs/evaluation/EVALUATION_STRATEGY.md` defines reproducible retrieval,
matching, grounding, agent and MCP metrics. No V3 result exists. Do not claim
quality, zero cost, cloud availability or production integration from plans or
local tests.

## Interview discussion points

- Keep identity/authorization outside the model.
- Ground outputs in source records and validate structured responses.
- Measure deterministic baselines before adding embeddings or agent planning.
- Treat free-tier model availability and privacy terms as runtime constraints.
