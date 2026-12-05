# ADR-006: CV/document parsing runtime

- **Status:** Deferred; no production parser/runtime selected.
- **Date:** 2026-11-30

## Context

Existing evidence is a synthetic local PDF/DOCX extraction smoke test only.
Cloudflare Worker CPU, memory and JS runtime suitability for document parsing
has not been tested. GitHub Actions is not a secure interactive runtime for
private CVs. OCR for scanned PDFs is unverified. PyMuPDF license requires
review.

## Decision

Do not accept real CV uploads until an isolated, cloud-hosted, zero-cost runtime
is validated for file bounds, signature/MIME checks, decompression/resource
limits, privacy, consent, secure temporary storage, deletion and throughput.
Offer manual profile entry as a future fallback. Extracted facts require user
verification; never invent credentials or experience.

## Consequences

Current files and local synthetic smoke evidence remain; no parser is added or
deployed. External AI processing requires explicit consent and data-term review.

Sources: [python-docx](https://python-docx.readthedocs.io/),
[pypdf](https://pypdf.readthedocs.io/),
[PyMuPDF license](https://github.com/pymupdf/PyMuPDF#license),
[Workers limits](https://developers.cloudflare.com/workers/platform/limits/).
