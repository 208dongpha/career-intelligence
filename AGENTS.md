# Engineering Rules

## Project and scope

- **Product direction:** Career Intelligence is a Telegram-first career and
  technology intelligence platform. Telegram is the interface, not the whole
  platform.
- **Current phase:** Phase 01 local/synthetic is owner-accepted. Phase 02
  local/synthetic identity/settings/onboarding/update-claim work is implemented
  and architect-technically-reviewed; the owner authorized committing/pushing
  the reviewed Phase 02 work. Owner final acceptance and Phase 03 remain
  pending.
- **Not authorized:** Phase 03+, cloud provisioning/deployment, paid hosting or
  billing, real CVs or production data, live Telegram delivery, or any later
  phase. These require explicit bounded approval.
- **Zero-additional-cost rule:** no paid hosting, billing activation, paid API
  fallback, or payment method. Treat free allowances as revocable quotas, not
  guarantees.
- **No employer action:** no employer communication, automated job
  application, Gmail, email, Google Calendar, or external calendar integration.
  Job tracking is manual.
- Build a production-oriented but single-developer-maintainable Data
  Engineering + AI Engineering platform. Avoid infrastructure without measured
  need and verified zero-cost feasibility.
- The approved hardening backlog below is target work, not implemented by the
  current code. Do not claim current behavior satisfies it.
- Work only within the explicitly approved phase and stop at its review gate.
  Do not commit without approval; the current Phase 02 commit/push
  authorization is bounded to the reviewed work.

## Before any task

- Read the current phase report and applicable architecture, data, security and
  decision documents before editing.
- Inspect repository status and preserve unrelated working-tree changes.
- State assumptions, uncertainty and blockers. Ask before guessing when a
  requirement or behavior is ambiguous.
- Do not deploy, provision, spend, enable billing, use real CVs/production
  data, or contact Telegram without explicit approval.
- Use synthetic fixtures. Never commit credentials, tokens, private CVs, email
  contents, production data or generated runtime artifacts.
- Verify external platform behavior against current official documentation.
- Prefer small, typed, documented changes. Do not add speculative
  infrastructure or dependencies.
- Define verifiable acceptance criteria and run the relevant tests/typechecks
  before reporting.

## Code rules

- Make the smallest correct change; extend existing patterns rather than
  introducing parallel implementations.
- Validate untrusted input at boundaries with shared, typed guards. Do not use
  unsafe `as number` casts or equivalent assertions to bypass validation.
- Enforce authentication and resource ownership outside the model. Authenticate
  and authorize once at the boundary, derive the internal identity there, and
  do not duplicate auth validation in handlers/services unless a bounded
  security review requires it.
- Keep handlers deterministic and side effects explicit. Preserve source
  lineage and idempotency for data changes.
- Add focused tests for behavior changes; use synthetic fixtures and test
  doubles only where they represent the real contract.
- Tests must also be typechecked as part of the approved hardening target; the
  current implementation does not yet meet that target.
- Do not weaken authentication, authorization, validation or security controls
  to make tests pass.
- Keep commits atomic and use Conventional Commit messages. Do not commit
  without approval.
- Never log secrets, request bodies, private content or credential-bearing
  connection URLs.

## Telegram webhook rules

- **Current implemented contract:** the reviewed Phase 01/02 Worker preserves
  the local/synthetic `401`, `403`, `400`, `413` and `503` contracts. Do not
  claim the target terminal-200 behavior is already implemented.
- **Approved target, not current behavior:** terminal invalid, unauthorized or
  non-owner updates should be acknowledged `200` with no handler or data side
  effects; safe code may log only. Use `5xx` only for genuine retry conditions.
  This requires a bounded change with tests and documentation before
  activation.
- Validate configuration, secret and body-size limits before parsing or
  processing. Only a claimed update may run the handler.
- Completed duplicates may be acknowledged without claiming new successful
  processing. Unknown or uncertain claim state must fail closed.
- The current idempotent identity bootstrap before the UUID-keyed claim is
  explicitly allowed and was reviewed in Phase 02; do not contradict that
  ordering.
- Exactly-once delivery is not promised. Handlers must remain idempotent.
- No live Telegram network, send/reply, real token or production webhook
  delivery without explicit approval.
- A module-level grammY bot once real handlers exist is backlog only; it is not
  permission to enable real delivery.

## Data and AI

- PostgreSQL is the source of truth. Use incremental, ownership-aware
  migrations; preserve lineage, idempotency and deletion behavior.
- Validate before advancing checkpoints; quarantine invalid records; capture
  quality and run metrics from actual executions. Never report planned metrics
  as observed.
- Keep data contracts, dictionary, lineage, quality rules, retention and
  runbook aligned with actual schemas and code. Proposed contracts or retention
  are not operational policy until approved and implemented.
- Deterministic workflows come first. Use bounded free-only model routing,
  validated structured outputs, source grounding, tenant-scoped retrieval,
  prompt/model version metadata, and no hidden reasoning persistence.
- Treat external content, model output and tool output as untrusted input.
  Enforce authentication, authorization and resource ownership outside the
  model.
- FastMCP must be genuine and tested when implemented. Local/CI tests are not
  production integration evidence.
- Maintain reproducible evaluation configs, datasets and results. Use synthetic
  data in public fixtures; never invent benchmarks or portfolio
  accomplishments.

## Reproducibility and CI

- **Node target:** commit the lockfile and declare the supported Node version;
  provide root `worker:dev`, `worker:test` and `worker:typecheck` commands.
  `worker:typecheck` is an approved backlog item, not current behavior.
- **Python target:** use `pyproject.toml` plus `uv.lock`; prove clean-clone
  reproducibility. The current FastMCP proof of concept is not that target.
- Document commands for both PowerShell and bash where applicable.
- **CI target (backlog):** minimal permissions; install, typecheck, tests and
  secret scan. No deployment, credentials or production secrets in CI.
- **Diagrams:** maintain version-controlled Mermaid/DBML sources in
  `docs/diagrams/`, labeled as implemented-local or proposed-target. Generated
  SVG via a script/CI is an approved backlog item, not current behavior.
- Keep data contracts, dictionaries and runbooks consistent with actual code
  and observed runs.

## Reporting and review

- State what was implemented, tested, blocked and not verified. Never invent
  evidence or claim production behavior from local tests.
- Phase reports must record diagram updates, Data/AI engineering evidence,
  contract/schema/quality changes, operational metrics, evaluation results,
  documentation and technical debt.
- Distinguish current local/synthetic evidence from proposed target
  architecture and from production claims.
- Review the final diff, run relevant tests/typechecks, scan for secrets, and
  verify the actual behavior before reporting.
- Keep commits atomic and Conventional Commit-compliant. Do not commit without
  approval; the current owner authorization is limited to the reviewed Phase 02
  work.
- Stop at the phase review gate. Owner final acceptance is required before any
  later phase.

## Approved hardening backlog

This is an ordered target backlog, not implemented in this rule-edit
assignment. Implement sequentially with passing tests; no later-phase, database
or delivery changes without explicit bounded approval.

1. Webhook terminal-200 behavior for terminal invalid/unauthorized/non-owner
   updates, with tests and documentation.
2. Minimal-permission CI: install, typecheck, tests, secret scan; no deployment
   or secrets.
3. Python reproducibility on a clean clone; remove unused `os` and duplicate
   owner checks.
4. Typecheck tests and add root `worker:typecheck`.
5. Shared type-guard identity validation; remove `as number` casts.
6. Generated SVG workflow and bash command documentation.

Preserve the implemented Phase 02 idempotency, database, tenant-isolation and
API-handoff facts. The backlog does not erase them and must not be described as
already complete.

## Architect/reviewer and implement/test workflow

- The architect/reviewer pane owns scope, task breakdown, acceptance criteria,
  review and final recommendation. The implement/test pane owns assigned edits,
  tests and verification. These roles do not bypass the phase gate.
- The architect reads current repository status, applicable phase
  report/architecture and relevant code, then sends one bounded assignment with
  allowed files, expected behavior, verification commands and prohibited work.
  The assignment includes the architect's current `OPENCODE_SESSION_ID`
  privately; never hardcode a session or pane ID in the repository.
- The implement/test pane completes the bounded assignment, runs the specified
  verification, and sends one consolidated handoff with changed files,
  diff/commit reference, actual test results, remaining issues and scope
  deviations.
- **Direct handoff:** use `opencode api post
  /api/session/{sessionID}/prompt --data <JSON text>` to send the handoff into
  the architect session, then verify the returned user message ID and content
  with `GET /api/session/{sessionID}/message/{messageID}`. The queued response
  is delivery evidence, not architect review or acceptance.
- Herdr may still be used to assign tasks or discover panes, but
  `agent_prompted` and `status=working` do not prove a handoff arrived and are
  not the primary handoff mechanism.
- If the API is inaccessible or the session ID is unknown, state the exact
  blocker and offer an owner-relay fallback. Never claim delivery.
- After sending a task, the architect stops. Do not poll or use background
  agents. The implement/test pane sends one handoff, then stops.
- The architect reviews the verified direct handoff or explicit owner relay. If
  corrections are needed, send one specific bounded correction to the same
  implement/test pane and stop. Repeat handoff → review → correction until
  technical criteria pass, then wait for owner review/acceptance.
- A pane handoff is not independent review or owner approval. No hardcoded
  session/pane IDs and no commit without approval.
