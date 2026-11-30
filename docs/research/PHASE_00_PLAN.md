# Phase 00 — Research and Feasibility Plan

**Status:** In progress; Phase 01 is out of scope.

## Outcomes

1. Record verified local toolchain and repository state.
2. Verify high-risk platform claims using official documentation.
3. Inventory job/technology sources without scraping or provisioning services.
4. Test the current FastMCP package and a synthetic local MCP client/server flow.
5. Record runtime, cost, iOS distribution, OAuth, and data-processing blockers.
6. Produce `docs/decisions/ADR-001-MCP-RUNTIME.md` and the Phase 00 report.

## Work sequence

| Step | Verification/evidence |
|---|---|
| Environment and git inspection | Recorded command output; clean initial worktree |
| Official-source review | Links, observed facts, and date in feasibility matrices |
| FastMCP local proof of concept | Locked tested version; client discovers/calls tool and reads resource/prompt |
| Authorization policy check | Positive and negative synthetic owner-claim tests |
| Runtime comparison | ADR compares options A/B/C; no production deployment or public endpoint |
| iOS feasibility | Official distribution constraints; device tests explicitly pending |
| Cost/source review | Free-tier evidence and unresolved/restricted source classification |
| Phase report | Actual commands, results, blockers, and pending review |

## Safety boundaries

- No paid services, account creation, cloud provisioning, public endpoint, or billing changes.
- No real CV, user account, private email, production data, or external job scraping.
- No Expo/EAS cloud build because it requires account interaction and iOS signing credentials.
- Stop at Phase 00 review; do not begin Phase 01.

## Acceptance evidence planned

- Environment snapshot and repository status.
- FastMCP local interoperability tests.
- Synthetic authorization-policy tests (not a claim of remote OAuth validation).
- Job-source and technology-source matrices.
- Free-tier/cost matrix with unknowns called out.
- MCP runtime ADR.
- Phase report with unmet acceptance criteria clearly marked BLOCKED or NOT RUN.
