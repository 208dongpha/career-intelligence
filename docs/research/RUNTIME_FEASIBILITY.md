# Document parsing and embedding runtime feasibility

**Checked:** 2026-11-30. No real CVs were used.

## CV parsing

| Candidate | Evidence | Decision / unresolved |
|---|---|---|
| Python isolated parser | PyMuPDF publishes Windows wheels and supports current Python versions. It is AGPL or commercial licensed. `python-docx` and its compatibility with Python 3.12/3.14 and document attack surface still need independent version/licensing review. | Candidate for isolated batch/remote processing, but license implications and an authenticated remote service are unresolved. Never upload real CVs to public CI. |
| TypeScript/API runtime | Cloudflare Worker CPU limit is 10 ms on free tier, with 128 MB memory and no local persistent filesystem. | Not proven suitable for full document parsing; large PDFs and parser bundle size need isolated benchmarks. |
| On-device iOS | Privacy-friendly and no backend parsing cost, but Expo Go/native compatibility, DOCX/PDF parser support, OCR, and memory/time performance not tested. | Candidate to explore; no scanned-document OCR claim. |
| GitHub Actions | Suitable for controlled batch work, not interactive processing; public repo data/secrets concerns and schedule inactivity apply. | Do not send private CVs or use this for live CV analysis. |

**Phase 00 disposition:** no parser selected. The Windows Python environment can run FastMCP on 3.12; that alone does not prove a production CV runtime. Scanned PDFs require OCR; a free, privacy-compatible OCR runtime is not verified.

## Embeddings

| Candidate | Evidence | Decision / unresolved |
|---|---|---|
| Cloudflare Workers AI | Published free allocation is 10,000 Neurons/day. | Candidate for public job text embeddings after model availability, output dimensions, terms, and measured quota are checked. Not tested; no assertion that all models are free. |
| Gemini Embedding | Gemini rate limits and eligibility vary by model/tier; some paid tiers require linked billing. | No model selected. Do not enable billing. Exact free embedding availability and applicable privacy conditions must be checked before use. |
| OpenRouter | Free-model routing is request-limited and model availability varies. | Not assumed to support production embeddings; verify per model/API and terms. |
| Local Python/CPU | Python available; no model downloaded or benchmarked. | Could avoid inference fees but compute, latency, model license, storage, and deployment not measured. |

No private CV embeddings should be transmitted to an external provider until consent, provider data terms, data minimization, model versioning, and deletion behavior are reviewed.

## References

- [PyMuPDF installation](https://pymupdf.readthedocs.io/en/latest/installation.html)
- [PyMuPDF licensing](https://github.com/pymupdf/PyMuPDF#license)
- [Cloudflare Python Worker packages](https://developers.cloudflare.com/workers/languages/python/packages/)
- [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- [Gemini API rate limits](https://ai.google.dev/gemini-api/docs/rate-limits)
- [OpenRouter free model limits](https://openrouter.ai/docs/api-reference/limits)
- [Expo SQLite SDK 58 docs](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/)
- [Expo Notifications SDK 58 docs](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/)
