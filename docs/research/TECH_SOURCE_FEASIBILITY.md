# Technology-source feasibility — V3

**Checked:** 2026-11-30. This is a conservative candidate inventory; no sources
were queried.

| Source | Candidate route | V3 disposition / open work |
|---|---|---|
| GitHub | REST/GraphQL API, public repository metadata | Verify exact endpoints, unauthenticated quota, terms and content/licensing; never execute repository code. |
| Hugging Face | Hub API | Verify API bucket/rate terms, model/dataset metadata rights and attribution. |
| arXiv | Export API | Verify request etiquette, metadata and full-text license. |
| Hacker News | Firebase API | Candidate public metadata; verify use/retention and rate behavior. |
| Reddit | Official Data API | No collection before current access approval, terms, quota and data policy. |
| OpenAI, Anthropic, Google DeepMind, NVIDIA, Google Cloud, AWS, Microsoft Research, Databricks, Meta AI | Official release pages/news feeds | Verify exact feed/API and terms publisher by publisher; do not infer RSS permission. |
| Engineering blogs | Publisher-owned pages/feeds | Allowlist and respect terms/robots, rate limits, copyright; retain attribution/link, not full-text republication. |

Technology weights in the project brief (career relevance 30%, interest 25%,
quality 20%, freshness 15%, novelty 10%) are experimental only. Popularity is
not quality. Record source URL, fetched-at, content hash, attribution and
per-source permissions. Deduplicate across deliveries; cap digests only after
data volume and user value are measured.

**Conclusion:** feasible architecture pattern, not yet an enabled source set.
No source availability, quota, or completeness claim is certified.

Historical inventory: prior content of this file and Git history. Sources:
[GitHub REST](https://docs.github.com/en/rest),
[Hugging Face Hub API](https://huggingface.co/docs/hub/en/api),
[Hugging Face rate limits](https://huggingface.co/docs/hub/en/rate-limits),
[arXiv API](https://info.arxiv.org/help/api/index.html),
[Hacker News API](https://github.com/HackerNews/API),
[Reddit Data API](https://www.reddit.com/dev/api/).
