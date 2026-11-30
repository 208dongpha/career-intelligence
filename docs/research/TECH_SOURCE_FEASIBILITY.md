# Technology-source feasibility matrix

**Checked:** 2026-11-30. This is a source inventory, not an enabled ingestion configuration.

| Source | Public/official route identified | Initial disposition / unresolved constraint |
|---|---|---|
| GitHub | REST/GraphQL APIs and Atom feeds exist | Verify precise endpoints, unauthenticated limits, and terms before scheduled ingestion: [GitHub REST API](https://docs.github.com/en/rest) |
| Hugging Face | Hub API; published API rate-limit docs | Candidate for repository/model metadata; obey per-bucket limits: [Hub API](https://huggingface.co/docs/hub/en/api), [rate limits](https://huggingface.co/docs/hub/en/rate-limits) |
| arXiv | Export API documented | Candidate; confirm request etiquette and metadata/full-text licensing: [arXiv API](https://info.arxiv.org/help/api/index.html) |
| Hacker News | Firebase API documented | Candidate for public metadata: [HN API](https://github.com/HackerNews/API) |
| Reddit | Official API subject to access and developer terms | No ingestion until current access approval, terms, quotas, and data policy are verified: [Reddit Data API](https://www.reddit.com/dev/api/) |
| OpenAI | Official news/research pages and feeds need feed-by-feed verification | Use links/metadata only after endpoint and reuse terms are checked |
| Anthropic | Official news/research pages and feeds need feed-by-feed verification | Use links/metadata only after endpoint and reuse terms are checked |
| Google DeepMind | Official publications/blog pages | Per-feed availability, access terms, and metadata extraction remain to verify |
| NVIDIA | Developer/research pages and feeds | Per-feed availability, access terms, and metadata extraction remain to verify |
| Google Cloud | Official release notes/blog feeds | Per-feed availability, access terms, and API limits remain to verify |
| AWS | Official What's New RSS and docs | Candidate; verify endpoint and reuse constraints before enabling |
| Microsoft Research | Official research/news pages | Per-feed/API availability and reuse terms remain to verify |
| Databricks | Official blog/product release notes | Per-feed availability and reuse terms remain to verify |
| Meta AI | Official research/blog pages | Per-feed/API availability and reuse terms remain to verify |
| Engineering blogs/docs | Individual publishers | Allowlist and respect robots/terms, rate limits, copyright, and attribution; do not redistribute full text |

## Initial policy

Prefer official API/feed metadata and source links; retain attribution and avoid full-text redistribution. Technology ingestion and source-health checks remain unimplemented pending per-source review.
