# V3 architecture diagrams

All diagrams in this directory are editable source and describe proposed target
architecture unless the file itself says otherwise. Dagster OSS is a Phase 03
future choice, not an implemented component. They do not represent deployed
services. Current code evidence is summarized in
`docs/review/PHASE_02_V3_REPORT.md` and `docs/review/PHASE_01_V3_REPORT.md`.

| View | Source | Status |
|---|---|---|
| System context (C4 L1) | `system-context.mmd` | Proposed |
| Container architecture (C4 L2) | `container-architecture.mmd` | Proposed; Worker/grammY, Phase 02 local PostgreSQL and FastMCP POCs only |
| Data pipeline | `data-pipeline.mmd` | Proposed |
| Pipeline DAG/dependencies | `pipeline-dag.mmd` | Proposed, not executable |
| Data lineage | `data-lineage.mmd` | Proposed |
| Logical data model | `logical-data-model.mmd` | Proposed |
| Candidate physical ERD | `physical-data-model.dbml` | Proposed PostgreSQL shape; not a migration |
| Implemented Phase 02 local schema | `phase02-local-data-model.dbml` | Implemented local PostgreSQL 16 subset; not Supabase or production |
| AI execution workflow | `ai-platform-target.mmd` | Proposed |
| MCP client/server | `mcp-client-server.mmd` | Proposed deployment; local FastMCP tests exist |
| CV and hybrid matching | `cv-and-matching.mmd` | Proposed |
| Technology intelligence | `technology-intelligence-pipeline.mmd` | Proposed |
| Background tasks and notifications | `background-and-notifications.mmd` | Proposed; no durable runner |
| Security/trust boundaries | `security-trust-boundaries.mmd` | Proposed diagram; initial design threat model exists; mitigations untested |
| Cloud deployment | `deployment-target.mmd` | Candidate topology; not provisioned |
| CI/CD | `ci-cd-target.mmd` | Proposed target; workflows must be inspected for actual checks |
| Critical request sequence | `critical-sequences.mmd` | Proposed; synthetic local auth tests cover only a subset |
| Application tracker state machine | `application-tracker-state.mmd` | Proposed manual transitions |
| General workflow/state view | `workflows-and-state.mmd` | Proposed |

As implementation evolves, add detailed component diagrams and separate
sequences for critical use cases where they clarify a real boundary. Update
diagrams in the same change as relevant behavior. Generate SVG only when a
consumer requires it; the editable source remains authoritative.
