# Phase 01 V3 report — local/synthetic foundation

**Date:** 2026-12-05

**Phase:** Phase 01 local/synthetic foundation accepted; Phase 02 local/synthetic database/identity work authorized

**Status:** Owner accepted the Phase 01 local/synthetic slice on 2026-12-06. This report describes that Phase 01 slice; the later Phase 02 local implementation is recorded in `PHASE_02_V3_REPORT.md` with architect technical review accepted and owner commit/push authorized; owner final acceptance remains pending.

**Cloud/deploy:** NOT AUTHORIZED

## Scope

Complete the local/synthetic Worker foundation: preserve the existing webhook
boundary, add genuine grammY command routing for `/start` and `/help`, and keep
the typed idempotency design unwired until Phase 02 provides atomic durable
storage. No real Telegram token, Telegram API call, network delivery, persistence
or production send/reply is implemented.

## Implemented

- Hono `POST /telegram/webhook` checks configuration and the timing-safe secret
  before reading the body, then enforces the 64 KiB actual byte limit, parses the
  update, and validates private chat and owner before local grammY routing; it
  preserves `413`, `400`, `401`, `403` and `503` contracts.
- A local grammY bot is created with synthetic bot info and a synthetic token.
  It routes `/start` and `/help` to deterministic local command intents, and the
  allowlisted callback data `menu:help` to a local callback intent after the
  route verifies `callback_query.from.id` and private
  `callback_query.message.chat.id` ownership. It does not call `bot.start`,
  `getMe`, `sendMessage`, `reply`, `answerCallbackQuery` or any Telegram API; the
  injected client fetch fails closed.
- Authenticated accepted responses are explicit:
  `{ accepted: true, mode: "local-synthetic", update_id, result }`.
  Supported commands return a command result; unsupported commands,
  non-command messages and unknown callback data return an explicit unsupported
  result. Supported callbacks return a callback result. Update types outside
  message/callback_query return `400 INVALID_UPDATE`.
- At Phase 01 completion the typed idempotency port was design-only and not
  wired into the webhook. Phase 02 later wired a local PostgreSQL claim; see
  `PHASE_02_V3_REPORT.md`. No Phase 01 duplicate/replay protection, persistence
  or side effect is claimed.
- No request body or secret is logged.

### Callback semantics

Telegram documents `CallbackQuery` with `id`, `from`, optional `message` or
`inline_message_id`, `chat_instance`, and optional `data` (or
`game_short_name`), with callback data limited to 64 bytes; clients normally
expect `answerCallbackQuery`. grammY exposes callback filtering through
`bot.callbackQuery`/`callback_query` queries. This local slice intentionally
requires `message.chat`, accepts only `data: "menu:help"`, rejects inline-only
and other callbacks, and does not call `answerCallbackQuery`.
Sources: [Telegram CallbackQuery](https://core.telegram.org/bots/api/types/callbackquery),
[grammY filter queries](https://grammy.dev/guide/filter-queries).

### Request path decision

The Hono route checks configuration and timing-safe secret before reading the
body, reads and enforces the 64 KiB limit, parses the update, validates private
chat and owner, then calls grammY's documented `bot.handleUpdate` with a local
bot instance. It does not use `webhookCallback`
because that adapter owns request parsing, timeout and response handling and
would duplicate or bypass the existing bounded-body and owner checks. No
`bot.start` or Telegram API method is used.

## Changed files

- `apps/worker/src/index.ts`: local grammY command routing after boundary checks
  and explicit local response contract.
- `apps/worker/src/bot.ts` (new): synthetic grammY bot, `/start` and `/help`
  handlers, fail-closed Telegram API client.
- `apps/worker/test/index.test.ts`: complete synthetic update fixtures, command
  and callback routing, unsupported handling and boundary regressions.
- `apps/worker/tsconfig.json`: WebWorker/Web API type isolation without global
  Node declarations.
- `apps/worker/package.json` and `apps/worker/package-lock.json`: `grammy`
  dependency and a normal unsuppressed `tsc --noEmit` typecheck.
- `apps/worker/README.md`: local simulation versus production integration.
- `docs/review/PHASE_01_V3_REPORT.md`: this report.
- `docs/review/PHASE_01_BLOCKERS.md`: Phase 01 exit status and Phase 02
  idempotency gate.

`apps/worker/src/update-idempotency.ts` and
`apps/worker/test/update-idempotency.test.ts` remain the slice 3 design and were
not modified. `docs/diagrams/security-trust-boundaries.mmd` was not changed.

## Dependency and typecheck decision

`grammy@^1.48.0` is the only added runtime dependency. Its declarations pull
Node-specific modules, which previously collided with the global
`@cloudflare/workers-types` declarations. The Worker `tsconfig.json` now uses
`lib: ["ES2022", "WebWorker"]` with an empty `types` list, keeping Node globals
out of this Web Worker source check. The normal script `tsc --noEmit` passes
without `--skipLibCheck`; application source is fully checked. Cloudflare-only
ambient globals are not part of this configuration and should be added in a
separate config if future code needs them.

## Test evidence

`npm --prefix apps/worker test`: **34 passed** in 2 test files.

| Area | Cases |
|---|---|
| Webhook boundary | Health/404, missing config 503, absent/wrong-length/same-length secret 401, oversize 413, malformed JSON 400, missing sender 400, unsupported update type 400, owner/group 403 |
| grammY local routing | `/start`, `/help`, unsupported command, non-command message, allowlisted `menu:help` callback, unsupported callback data, synthetic runtime comparator branch |
| Callback security | Missing chat 400, foreign owner 403, cross-chat 400, group 403, oversized data 400, empty data 400 |
| Idempotency design | First claim, duplicate, store unknown, claim throw, distinct update IDs, bot/owner scope |

FastMCP local test run (Architect, 2026-12-05):
`uv run --no-project --python 3.12 --with fastmcp==4.2.6 --with pytest
--with pytest-asyncio --with uvicorn python -m pytest
services/mcp_server_poc/test_server.py -q` => **11 passed in 33.09s**. A local
recheck also passed 11/11 in 22.39s. This is local/synthetic transport/auth
evidence only; no production IdP, host, network or FastMCP deployment is
claimed.

- `npm --prefix apps/worker run typecheck`: PASS (`tsc --noEmit`, no suppression).
- `npx tsc --noEmit` from `apps/worker`: PASS.
- `git diff --check`: PASS, with line-ending notices only.

Local Wrangler smoke (no cloud, no Telegram network):

- `GET /health` returned `{"status":"ok"}`.
- A synthetic authenticated `/start` webhook returned
  `{"accepted":true,"mode":"local-synthetic","update_id":9902,"result":{"kind":"command","command":"start","chatId":12345,"userId":12345}}`.
- A synthetic authenticated `menu:help` callback returned
  `{"accepted":true,"mode":"local-synthetic","update_id":9903,"result":{"kind":"callback","callbackData":"menu:help","chatId":12345,"userId":12345}}`.

The local bot uses fail-closed client fetch and synthetic bot info, so command
and callback handling do not contact Telegram.

## Diagram, data and AI evidence

- **Diagram:** `security-trust-boundaries.mmd` remains the proposed target
  diagram; no state change was needed. The Worker's current local PoC now
  includes grammY command routing, but it is not a deployed-state diagram.
- **Data:** no schema, durable store, checkpoint, lineage, quality or retention
  implementation changed in the Phase 01 slice. The idempotency types/port were
  design-only at that point; Phase 02 later added the local PostgreSQL schema
  and claim.
- **AI:** no provider, model, embedding, retrieval or evaluation work was added.
  Command routing is deterministic local logic only.
- **Metrics:** only actual test counts and the local smoke result above; no
  latency, throughput, quality or production metric is claimed.

## Phase 01 exit criteria

- Local auth/allowlist/private-chat boundary and 64 KiB body limit: **met
  locally**.
- Synthetic webhook, command routing and allowlisted callback-menu intent tests:
  **met locally**.
- No live bot token required for local tests: **met**.
- **Phase 01 idempotency: UNMET for durable coverage.** The typed port and
  test-only in-memory fake existed, but no atomic durable claim, persistence or
  recovery/retry behavior was implemented in the Phase 01 slice. Phase 02 later
  added and tested the local PostgreSQL claim; see `PHASE_02_V3_REPORT.md`.
- Owner accepted the Phase 01 local/synthetic slice on 2026-12-06 and authorized
  Phase 02 local/synthetic database/identity work.

## Limitations and remaining gates

- No live Telegram token, webhook delivery, Bot API call or end-to-end Telegram
  roundtrip; no `bot.start` and no outbound send/reply.
- No inline keyboard rendering, `answerCallbackQuery` or production callback
  delivery; only the allowlisted `menu:help` callback intent is routed locally.
  Non-message/non-callback updates are rejected `400`.
- No durable idempotency, replay protection, persistence or side effects in the
  Phase 01 slice. Phase 02 later added a local PostgreSQL claim; see
  `PHASE_02_V3_REPORT.md`. Production behavior remains unverified.
- No rate limiting, content-type policy, audit logging or production
  observability.
- The Cloudflare-native `crypto.subtle.timingSafeEqual` path is guarded and
  covered by a runtime-comparator test; local Node uses a constant-time fallback.
- Full dev dependency audit still reports the Wrangler/miniflare/ws toolchain
  advisories; `npm audit --omit=dev` is clean. This slice did not change the dev
  toolchain.
- No cloud deployment, billing, real CV, real user data or production
  credentials were used.

## Review status

Architect local review/verification passed on 2026-12-05. Owner accepted the
Phase 01 local/synthetic slice on 2026-12-06. The later Phase 02 local
implementation is recorded in `PHASE_02_V3_REPORT.md`; this report is not an
independent review or production approval.

## Phase 02 authorization and local implementation (2026-12-06)

Owner authorized Phase 02 for local/synthetic database/identity work only. No
cloud provisioning/deployment, real CVs or production data, paid services,
commits/pushes, or production PostgreSQL/RLS claim is authorized.

The authorized local slice was implemented and verified against a local
PostgreSQL 16.15 container: bot-scoped identity mapping, tenant-scoped
settings/onboarding, cascade deletion and atomic durable update claims with
lease fencing and bounded recovery. Evidence, response-contract changes and
remaining production gaps are recorded in `PHASE_02_V3_REPORT.md`. This does
not establish Supabase/cloud PostgreSQL, production RLS, pooling, backup,
private Storage or live Telegram behavior. Architect technical review accepted
the local/synthetic scope and the owner authorized commit/push; owner final
acceptance remains pending.
