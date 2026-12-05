# CV processing feasibility

**Checked:** 2026-11-30. No real CVs used. Synthetic DOCX/PDF text extraction
was a local smoke check only; no production parser has been selected.

| Candidate | Capability and constraints | Status |
|---|---|---|
| Python `python-docx` / `pypdf` | Existing synthetic files each yielded 36 characters locally (Python 3.14.5); timing was smoke-only. Layout, malformed files, macros, resource exhaustion and security were not tested. | Local smoke evidence only; no cloud runtime. |
| PyMuPDF | Candidate PDF parser; license is AGPL/commercial and must be assessed before adoption. CPU/memory and document handling not benchmarked. | Unselected. |
| Cloudflare Worker | Low CPU budget on Free tier and JS runtime; no parser bundle/runtime benchmark. | Do not assume it can safely parse large documents. |
| GitHub Actions | Batch CI runner, not interactive user-data processing; private CVs must not be sent to public CI. | Not appropriate as MVP interactive parser. |
| OCR | Scanned PDFs need OCR, which adds cost, privacy and runtime questions. | Not established; disclose unsupported scanned documents and provide manual entry. |

**MVP feasibility condition:** accept bounded PDF/DOCX only after defining size,
MIME/signature validation, decompression/resource limits, malware/document
handling, private temporary storage, consent, deletion, and a cloud runner tested
without laptop dependency. Extracted fields remain unverified until user review.
Never fabricate skills/experience. Redact unnecessary identifiers before any
external AI call; do not send CVs to free providers without explicit informed
consent and provider data-policy review.

**Conclusion:** synthetic local extraction is proven; secure, cloud-hosted,
zero-cost private CV parsing is not. Manual profile entry is a fallback.

Sources: [python-docx](https://python-docx.readthedocs.io/),
[pypdf](https://pypdf.readthedocs.io/),
[PyMuPDF license](https://github.com/pymupdf/PyMuPDF#license),
[Cloudflare Python packages](https://developers.cloudflare.com/workers/languages/python/packages/),
[Workers limits](https://developers.cloudflare.com/workers/platform/limits/).
