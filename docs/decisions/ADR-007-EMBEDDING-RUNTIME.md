# ADR-007: Embedding runtime

- **Status:** Deferred pending quality, privacy, cost and runtime benchmark.
- **Date:** 2026-11-30

## Context

No suitable bi-encoder is cached or benchmarked. Embedding inference and retrieval quality for
Vietnamese/English content are unmeasured. A pricing table does not guarantee
that a model is included in a free allowance.

## Decision

Start with deterministic matching and PostgreSQL full-text retrieval where
adequate. Evaluate multilingual-e5-small and alternatives on versioned synthetic
and owner-reviewed labels before adoption. Record model/version, dimensions,
normalization, content hash, timestamp, quality, latency, memory and storage.
Never compare vectors from incompatible model spaces. Use provider inference
only after exact free eligibility, privacy and retention are verified.

## Consequences

No embedding model, schema, or vector index is implemented. HNSW
must wait for dataset and latency evidence.

Sources: [multilingual-E5 model card](https://huggingface.co/intfloat/multilingual-e5-small),
[BGE-M3 model card](https://huggingface.co/BAAI/bge-m3),
[Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/).
