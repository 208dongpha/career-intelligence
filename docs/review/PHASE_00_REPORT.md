# PHASE 00 REPORT — Research and Feasibility

**Date:** 2026-11-30
**Phase status:** Incomplete; critical feasibility items blocked
**Review status:** PENDING INDEPENDENT REVIEW

## Executive summary

The empty repository now contains permanent project rules, feasibility research, a proposed MCP runtime ADR, a synthetic FastMCP proof of concept, and a minimal Expo mobile proof of concept. Local automated checks establish that FastMCP 4.2.6 works with an in-memory MCP client for tool discovery/calls, structured tool results, prompt retrieval, and safe hiding of a private resource from an unauthenticated client. The synthetic owner/scope policy passed allow/deny unit tests.

The mobile proof of concept compiles and exports an iOS JavaScript bundle. Expo Doctor reports 20/20 checks passed. SQLite persistence and scheduled local notifications are wired in the app but have **not** been exercised on a simulator or physical iPhone.

Phase 00 is **not accepted as complete**. No authenticated remote MCP request was tested; no production FastMCP runtime was verified; Cloudflare/Supabase were not provisioned; no job source has been authorized/enabled; no live provider quota was tested; and no physical iPhone, Apple signing, OAuth, or backend connectivity tests were performed. Most importantly, the combined requirement for always-on independent backend plus free standalone iPhone sideloading is not demonstrated. Expo's current internal iOS distribution documentation says Ad Hoc provisioning requires paid Apple Developer Program membership. Do not begin Phase 01 pending review and owner decision.

## Scope

| Requirement | Status |
|---|---|
| Inspect local environment and repository | PASS — Windows, empty Git repository, `master`, initially clean |
| Add permanent engineering rules | PASS — `AGENTS.md`; Expo scaffold also supplied `apps/mobile/AGENTS.md` |
| Phase 00 research plan | PASS — `docs/research/PHASE_00_PLAN.md` |
| Job source feasibility matrix | PARTIAL — all ten source categories listed; source-specific authorized access remains unverified for most |
| Technology source feasibility matrix | PARTIAL — all requested sources listed; per-feed permissions/rate limits remain to be checked |
| Free-tier / cost matrix | PARTIAL — official documented quotas captured; no account-specific usage or service provisioning |
| CV parsing / embeddings | PARTIAL — candidate runtimes and constraints recorded; no real-document or embedding benchmark |
| FastMCP package and local Client/Server test | PASS — FastMCP 4.2.6, Python 3.12.14 via `uv`, in-memory protocol integration |
| Authenticated remote MCP test | BLOCKED — no identity provider, remote runtime, credentials, or authorization token |
| Synthetic unauthorized access test | PASS — private resource hidden from no-token in-memory client; owner/scope policy deny tests pass |
| Windows-to-iPhone standalone workflow | BLOCKED — no iPhone interaction, Apple signing, or EAS account/build |
| Local notifications / SQLite physical test | NOT RUN — implementation exists; requires iPhone/simulator runtime |
| REST backend / Supabase connectivity / OAuth | NOT RUN — no credentials or project; no services created |
| Phase report | PASS — this document |

## Implementation

- `AGENTS.md`: phase, safety, evidence, security, cost, testing, and approval rules.
- `docs/research/PHASE_00_PLAN.md`: bounded work plan and acceptance evidence.
- `docs/research/JOB_SOURCE_FEASIBILITY.md`: ten job-source dispositions and access caveats.
- `docs/research/TECH_SOURCE_FEASIBILITY.md`: technology-source inventory and conservative ingestion policy.
- `docs/research/COST_FEASIBILITY.md`: published free quotas, cost risks, capacity scenarios, and guardrails.
- `docs/research/RUNTIME_FEASIBILITY.md`: PDF/DOCX and embeddings runtime candidates.
- `docs/decisions/ADR-001-MCP-RUNTIME.md`: compares the three required runtime options; decision remains open.
- `services/mcp_server_poc/server.py`: one synthetic read-only job tool, private synthetic profile resource, parameterized prompt, and owner/scope check.
- `services/mcp_server_poc/test_server.py`: local client/server behavior and synthetic authorization-policy checks.
- `apps/mobile/`: Expo SDK 58 blank TypeScript proof of concept with a persistent SQLite row counter and an opt-in scheduled local notification.
- `apps/mobile/package-lock.json`: dependency lockfile for the mobile proof of concept.

The Expo CLI created the mobile app rules file and lint configuration/dependencies after the project-specific `expo lint` command was invoked. No production application screens or product features were built.

## Architecture decisions

### MCP

**No production option is selected.** FastMCP 4.2.6 and Streamable HTTP/authentication capabilities are verified from official docs, but no free Python runtime was shown to satisfy authenticated Streamable HTTP, availability, inactivity, and zero-cost requirements. Cloudflare Workers are not yet a verified FastMCP runtime. Option C is the most conservative personal no-cost fallback, but it does not expose FastMCP remotely and would change the intended production strategy. Any selection requires owner approval.

The in-memory FastMCP client test is not an authenticated transport test. FastMCP's docs state that component auth checks are skipped in stdio/local contexts; therefore the test covers local interoperability plus an independent synthetic policy check, not token issuance, JWT validation, OAuth, or request-bound identity.

### Mobile

Expo SDK 58 was generated by the current `create-expo-app` template on 2026-11-30. `expo-sqlite` and `expo-notifications` were installed via `expo install`; local notifications are documented as available in Expo Go, but local functionality was not run on a device.

No standalone iOS binary was built. Expo's official internal-distribution docs say iOS Ad Hoc requires a paid Apple Developer account, which conflicts with the no-purchase requirement. Apple free-account profile expiry and the exact acceptable owner workflow should be confirmed by the owner before any build/signing attempt.

## Changed files

See the files listed under **Implementation**. Generated Expo template files are in `apps/mobile/`; `node_modules/` and `dist/` are ignored by its `.gitignore`. No changes were staged or committed.

## Commands executed

| Command | Result |
|---|---|
| `Get-Location; Get-ChildItem -Force; git status --short --branch; node --version; npm --version; python --version; git --version` | Windows workspace `D:\Dongphh\AI-career`; initially clean Git branch `master`; Node 24.16.0; npm 11.15.0; system Python 3.14.5; Git 2.53.0 |
| `uv run --with fastmcp -- python -c "import fastmcp, sys; ..."` | FastMCP 4.2.6 installed; `uv` selected Python 3.12.14 |
| `uv run --with fastmcp==4.2.6 --with pytest --with pytest-asyncio pytest -q services/mcp_server_poc/test_server.py` | First run: 1 failed, 2 passed because an unauthorized resource was incorrectly expected to appear in listing; test corrected to expect hidden resource. Final run below. |
| `uv run --with fastmcp==4.2.6 --with pytest --with pytest-asyncio pytest -q services/mcp_server_poc/test_server.py` | Final run after tightening the expected protocol error: 3 passed in 2.97 seconds; pytest-asyncio emitted a configuration deprecation warning. |
| `npx --yes create-expo-app@latest apps/mobile --template blank-typescript --yes` | Created Expo SDK 58 app; npm reported 3 moderate dependency vulnerabilities during install |
| `npx expo install expo-sqlite expo-notifications` | Added SDK-compatible versions and config plugin |
| `npx tsc --noEmit` (mobile) | PASS; no output |
| `npx expo-doctor` (mobile) | PASS; 20/20 checks |
| `npx expo export --platform ios` (mobile) | PASS; bundled iOS JavaScript export (1.7 MB); not a signed IPA |
| `npx expo lint` (mobile) | PASS; Expo CLI configured ESLint and installed ESLint 9 / Expo config; second run PASS |
| `npm audit --omit=dev --json` (mobile) | FAIL/security finding: 3 moderate advisories, no high/critical. `minimatch` transitive via `@expo/fingerprint`/Expo; npm's suggested fix downgrades Expo to SDK 52, not applied. |
| `Get-Command xcodebuild, xcrun, adb ...` | No tools found in Windows PATH |
| `Get-Command gitleaks ...` | Gitleaks unavailable; no secret scan run |

## Test evidence

| Test | Command / environment | Expected | Actual | Status |
|---|---|---|---|---|
| MCP client tool discovery/call and structured result | `uv run --with fastmcp==4.2.6 --with pytest --with pytest-asyncio pytest -q services/mcp_server_poc/test_server.py`; local in-memory transport, synthetic data | Discover `search_jobs`; call returns synthetic structured job | Verified by test assertion | PASS |
| MCP resource authorization visibility | Same test command; in-memory client with no token | Private resource not listed/readable | Resource hidden and read raises `NotFoundError` | PASS |
| MCP prompt discovery/retrieval | Same test command | Prompt listed and parameterized prompt contains guard text | Verified | PASS |
| Synthetic owner/scope authorization policy | Same test command | Matching owner + scope accepted; wrong owner/missing scope rejected | Verified | PASS |
| Remote authentication / JWT / OAuth / audience / tenant enforcement | No credentials or compatible server | Valid access succeeds, invalid/unauthorized access denied | Not exercised; local in-memory auth is not a remote transport test | BLOCKED |
| Expo TypeScript | `npx tsc --noEmit`; mobile folder | No TS errors | No output, exit 0 | PASS |
| Expo config/dependency check | `npx expo-doctor`; mobile folder | No config/dependency findings | 20/20 passed | PASS |
| iOS bundle export | `npx expo export --platform ios`; mobile folder | iOS JS bundle generated | Bundle exported; no IPA/signing | PASS (bundle only) |
| Expo lint | `npx expo lint`; mobile folder | Lint exits successfully | Exit 0 after auto-configuring ESLint | PASS |
| iOS SQLite durability / notifications | Physical iPhone or simulator | Save survives restart; local notification appears on schedule | Not run | NOT RUN |
| Secret scan | Gitleaks | No committed secrets | Tool unavailable; no secrets were configured | NOT RUN |

## MCP review

- **Tools:** `search_jobs` (synthetic read-only).
- **Resources:** `career://profile/current` (synthetic private resource, guarded by owner subject + `profile:read` scope).
- **Prompts:** `explain_job_match`.
- **Transport:** In-memory FastMCP Client/Server only; no stdio or Streamable HTTP server session tested.
- **Authentication:** Not implemented/configured for this PoC; no tokens accepted or validated.
- **Authorization:** synthetic AuthCheck policy and independent unit tests; no claim that authentication is production-ready.
- **Protocol compatibility:** local FastMCP Client interoperated with local FastMCP Server for tools/resources/prompts; no cross-vendor client or remote protocol version matrix tested.
- **Limitations:** no database, REST API, real user identity, endpoint, persistent service, or server deployment.

## Security review

- No secret, real CV, production data, OAuth token, or provider key was used.
- The private resource is synthetic. Unauthorized client visibility is denied in the in-memory protocol test; actual remote token verification and user/tenant isolation remain unverified.
- Job descriptions, external tool outputs, parser inputs, and provider data have not been processed.
- npm audit reports 3 moderate vulnerabilities through `minimatch` and Expo fingerprinting. No safe compatible fix established; do not apply the proposed major Expo downgrade without review.
- Gitleaks was unavailable. No application security audit or RLS test exists in Phase 00.

## Cost review

- Services provisioned: none.
- Payments, plans, billing, Apple Developer membership, domains, and provider keys: none.
- FastMCP: local package installation only.
- Expo: local npm dependencies only; no paid service usage or cloud build.
- Published free limits and risks: `docs/research/COST_FEASIBILITY.md`.
- Zero-cost feasibility is **not established** for always-on Supabase (free-project pause risk), remote FastMCP hosting, nor free standalone iOS sideloading.

## Performance results

- No runtime, matching, database, or load benchmarks run.
- Mobile export took approximately 15 seconds reported by Expo CLI; this is an observed local bundle build, not a performance benchmark.
- MCP operation timings were not captured.

## Known limitations

- Job-source authorization is unresolved for most requested boards; no collectors exist.
- Production FastMCP runtime and remote authentication are unresolved.
- Mobile POC is SDK 58, not the product UI or Expo Router app; no physical device or iOS IPA.
- SQLite and local-notification code paths have not run on iPhone.
- No API, Supabase database, RLS, storage, AI provider, embeddings, Gmail, Calendar, CI, or scheduled pipeline exists.
- CV parsing, OCR, and embedding providers remain unselected.
- Three moderate npm audit findings remain open.
- This report is evidence of feasibility work only, not product readiness.

## Blockers and required owner actions

1. Decide whether the zero-cost constraint can coexist with standalone iOS installation when Apple's current Ad Hoc distribution documentation requires a paid membership; do not purchase membership unless explicitly authorized.
2. For any account-specific testing, owner may create/authorize free provider accounts and explicitly confirm no billing/payment method will be enabled. No credentials should be pasted into chat or committed.
3. Provide a physical iPhone for testing local SQLite and local notifications; owner performs Apple authentication.
4. Decide whether to pursue a reviewed Option B or Option C only if no qualifying FastMCP remote runtime is available. No silent production substitution.
5. Independent reviewer should review report, MCP policy test limitations, Expo audit findings, source permissions, and cost assumptions.

## Acceptance criteria

| Criterion | Status |
|---|---|
| Windows development environment inspected | PASS |
| Expo app scaffolded and iOS JS bundle generated | PASS |
| Standalone iOS signed build / sideload feasibility | BLOCKED |
| Physical iPhone install / power-off / notifications | NOT RUN |
| Local notifications and SQLite | IMPLEMENTED, NOT DEVICE-TESTED |
| Cloudflare compatibility with lightweight TypeScript Worker | DOC REVIEW ONLY; no runtime prototype |
| Supabase connectivity and availability | NOT RUN; pause risk documented |
| Verified free-tier limits | PARTIAL; official published quotas captured, live account limits not tested |
| Authorized job source availability | PARTIAL; no collectors enabled, most permissions not verified |
| Technology source availability | PARTIAL; inventory, per-feed review pending |
| CV parsing runtime | PARTIAL; candidate constraints documented, no parser test |
| Embedding runtime | PARTIAL; candidates documented, no embedding test |
| Free AI providers | PARTIAL; published limits captured; no credentials/model calls |
| FastMCP local execution | PASS |
| MCP discovery, tool, resource, prompt operation | PASS, local in-memory only |
| Authenticated and unauthorized MCP access | PARTIAL — unauthorized visibility/policy tested; actual authenticated transport BLOCKED |
| Google OAuth feasibility | BLOCKED / NOT RUN |
| Financial risk assessment | PASS — no paid resources created; risks documented |

## Next-phase proposal

Do **not** start Phase 01 until independent review and explicit owner approval. If review approves continuing, first resolve the iOS distribution decision and select/approve an MCP runtime. The next phase would be repository foundation only after those gates.

## Review status

**PENDING INDEPENDENT REVIEW**
