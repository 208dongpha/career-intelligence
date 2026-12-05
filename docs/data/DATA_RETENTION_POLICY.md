# V3 data retention policy — proposal

**Status:** Proposed, not approved or implemented. Retention periods below are
planning values only; they are not an operational promise.

| Data class | Proposal | Deletion / governance |
|---|---:|---|
| User CV/profile and extracted facts | Until user deletion | Private; explicit consent; delete object, versions, derived embeddings and matches |
| Application tracker and user feedback | Until user deletion | User-owned; manual status only |
| Conversation content | Off by default or short configurable retention (proposal: 30 days) | Store only where needed; no hidden reasoning |
| Pipeline/task logs | 14 days proposed | Exclude raw payloads and sensitive text |
| Raw permitted source records (Bronze) | 7 days proposed | Source-specific terms override; immutable during period |
| Canonical public-source items | 90 days proposed | Retain only where licensing/terms permit |
| AI cache | 7–30 days proposed | Private-scoped keys; avoid sensitive input; purge on deletion |
| Notification delivery metadata | 30 days proposed | Payload references minimized; user deletion applies |
| Quarantine | Short bounded period to be selected per source | Restricted; payload minimized; reason and lineage retained as permitted |
| Backups | Provider-defined until verified | Do not promise immediate erasure before actual backup behavior is known |

Before policy activation, record data owner, purpose, legal/source basis, exact
storage location, access role, deletion mechanism, backup behavior, and evidence
of deletion. Apply source-specific licenses/terms where stricter. No retention
job, deletion workflow, or backup behavior has been tested.
