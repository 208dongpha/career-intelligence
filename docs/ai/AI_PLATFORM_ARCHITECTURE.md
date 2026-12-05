# V3 AI Engineering platform

**Status:** Proposed target architecture; no V3 AI orchestration or model
provider is implemented.

## Boundaries

1. **Intent classification:** typed route to deterministic workflow, retrieval
   answer, or bounded agent; unknown intent fails safely.
2. **Context construction:** use structured career profile, preferences and
   explicitly selected records first; include source IDs and privacy filtering.
3. **Retrieval:** metadata filters and PostgreSQL full-text first; semantic
   retrieval/reranking only after a representative evaluation.
4. **Memory:** explicit user-approved facts with source, scope and deletion;
   no hidden chain-of-thought persistence.
5. **Model routing:** provider-independent interface, exact free-model
   allowlist, token/request/time budgets, privacy check and no paid fallback.
6. **Orchestration/tools:** bounded steps and validated arguments; every
   authorization decision is outside the model.
7. **MCP:** FastMCP is genuine and testable locally/CI; production exposure is
   unresolved until an authenticated free runtime is proven.
8. **Output verification:** schema validation, source-grounding and unsupported
   claim checks; invalid output is rejected or replaced by deterministic
   unavailability.
9. **Observability/evaluation:** record model/prompt/config versions, timing,
   usage and outcome class without logging sensitive prompts or hidden reasoning.

## Retrieval strategy

Initial baseline: deterministic filters + PostgreSQL full text. Candidate
hybrid: combine normalized metadata constraints, full-text ranking and optional
version-compatible vector retrieval; reranking is deferred until Recall@K or
NDCG evidence shows a need. Tenant filters must be applied before retrieval and
remain enforced by the data/service layer.

## LLMOps controls

Prompt templates are versioned. Structured outputs use schema validation.
Retries are bounded and restricted to transient provider errors. Circuit
breakers and cache keys include user scope when data is private. Cache excludes
sensitive CV text by default. Usage dashboards report actual provider responses
and quota headers only; no zero-cost claim until quota enforcement and billing
behavior are tested.

See `docs/diagrams/ai-platform-target.mmd` and
`docs/evaluation/EVALUATION_STRATEGY.md`.
