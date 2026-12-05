# Embedding runtime feasibility

**Checked:** 2026-11-30. No new model weights downloaded; no inference benchmark
or provider call performed.

Prior inspection found only a cached XLM-RoBERTa sequence-classification
cross-encoder, not a bi-encoder embedding model. Therefore Vietnamese/English
retrieval quality, vector dimensions, latency, RAM, model loading, dedup quality
and CPU cost are **NOT RUN**.

Candidate evaluation: multilingual-e5-small (initial candidate), all-MiniLM-L6-v2
(English baseline), multilingual-e5-base and BGE-M3. Compare same labeled
Vietnamese/English CV/job and source-item pairs; record model/version,
normalization/instruction format, dimensions, content hash, timestamps, quality,
latency, memory and vector bytes. Never compare cosine scores from incompatible
embedding spaces. Cache/reuse only on matching model and content hash.

Workers AI currently documents 10,000 free Neurons/day and lists BGE-M3 among
priced models; verify that the exact model route is free under the account's
current plan and that it meets privacy requirements. A listed rate is not proof
of free eligibility. Local Python CPU avoids per-call provider cost but cannot
be a production runtime if it requires the owner's laptop.

**Conclusion:** embeddings are optional and deferred until a representative
benchmark shows measurable value and a compliant free runtime is verified.
Start with PostgreSQL full text and deterministic matching if appropriate.

Sources: [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/),
[Sentence Transformers usage](https://www.sbert.net/docs/sentence_transformer/usage/semantic_textual_similarity.html),
[multilingual-E5 model card](https://huggingface.co/intfloat/multilingual-e5-small),
[BGE-M3 model card](https://huggingface.co/BAAI/bge-m3).
