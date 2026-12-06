# Cloudflare Worker PoC

Local Hono + grammY health/readiness and synthetic Telegram webhook proof of
concept. No account, deployment, production binding, or paid service is
configured.

```powershell
cd apps/worker
npm ci
npm test
npm run typecheck
npm run test:pg
npm run typecheck:db
npm run dev
```

`npm test` is the unit-only suite and explicitly excludes the PostgreSQL file,
so it runs without a database. `npm run test:pg` runs the dedicated PostgreSQL
integration and safety tests; it fails visibly when the local database is
unavailable or the target is invalid instead of skipping to green. The current
local counts are 52 unit tests and 17 PostgreSQL tests (11 integration plus 6
safety tests).

While Wrangler is running, test with:

```powershell
Invoke-RestMethod http://127.0.0.1:8787/health
Invoke-RestMethod http://127.0.0.1:8787/ready
```

The optional `/telegram/webhook` route is synthetic feasibility code. It requires
`TELEGRAM_WEBHOOK_SECRET` and `TELEGRAM_OWNER_IDS`, accepts only private chats
from an allowlisted numeric owner ID, and checks configuration and the secret
before reading the body. It enforces a 64 KiB raw-body limit by actual bytes
rather than trusting `Content-Length`; oversized requests return 413, malformed
JSON/shape returns 400, missing configuration returns 503 and a wrong secret
returns 401. It does not log request bodies or secrets.

After those checks, the route resolves the bot-scoped Telegram subject to a
backend-created internal UUID and claims the update in the injected
`PHASE02_STORE` before running the local grammY handler. The local PostgreSQL
store uses a unique `(bot_id, owner_user_id, telegram_update_id)` claim,
`processing`/`completed`/`failed` state, a 30-second lease, a fencing token and
three bounded attempts. Only a claimed update is processed; completed duplicates
return `processing: "duplicate-completed"` without repeating work. An active
lease returns `409 UPDATE_IN_PROGRESS`; an exhausted/unknown claim returns
`503 CLAIM_FAILED`; a stale completion returns `409 UPDATE_LEASE_LOST`. A valid
request without a store returns `503 DATABASE_NOT_CONFIGURED`. This is not
exactly-once delivery, and future side effects must remain idempotent.

The local grammY bot uses synthetic bot info and a synthetic token. It routes
`/start` and `/help` to local command intents, and the bounded allowlisted
callback data `menu:help` to a local callback intent. Callback routing also
verifies that `callback_query.from.id` matches a private
`callback_query.message.chat.id` and the owner allowlist. It never calls
`bot.start`, `getMe`, `sendMessage`, `reply`, `answerCallbackQuery` or any
Telegram Bot API method; the injected client fetch fails closed. An authenticated
request returns
`{ accepted: true, mode: "local-synthetic", update_id, processing: "completed", result }`.
Unsupported commands, non-command messages and unknown callback data return an
unsupported local result; update types outside message/callback_query return
400.

`PHASE02_STORE` is a dependency-injection seam for tests and the local harness.
`wrangler dev` does not provide a PostgreSQL binding, so a valid webhook request
returns `503 DATABASE_NOT_CONFIGURED` there. The local PostgreSQL integration is
exercised by Vitest through the Hono handler, not by Wrangler. No Supabase,
Hyperdrive, production pooling or production RLS is configured.

Deployment is intentionally manual and is not authorized by this PoC:

1. Confirm the Cloudflare account's plan, payment settings, and free allowance.
2. Configure a Worker spending limit in the dashboard before deployment.
3. Sign in locally using the official Wrangler login command.
4. From this directory, run `npm run deploy` only after owner authorization.
5. Verify the deployment URL, health endpoints, usage, and spend guardrails.

Do not add production secrets to source control. Free-tier limits are documented
in `docs/research/COST_FEASIBILITY.md`.
