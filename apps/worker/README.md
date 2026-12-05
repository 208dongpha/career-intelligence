# Cloudflare Worker PoC

Local Hono + grammY health/readiness and synthetic Telegram webhook proof of
concept. No account, deployment, binding, or paid service is configured.

```powershell
cd apps/worker
npm ci
npm test
npm run typecheck
npm run dev
```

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

After the pre-body configuration/secret checks and update validation, the route
runs a local grammY bot with synthetic bot info and a synthetic token. It routes `/start` and `/help` to local command intents, and
the bounded allowlisted callback data `menu:help` to a local callback intent.
Callback routing also verifies that `callback_query.from.id` matches a private
`callback_query.message.chat.id` and the owner allowlist. It never calls
`bot.start`, `getMe`, `sendMessage`, `reply`, `answerCallbackQuery` or any
Telegram Bot API method; the injected client fetch fails closed. An authenticated
request returns
`{ accepted: true, mode: "local-synthetic", update_id, result }`. Unsupported
commands, non-command messages and unknown callback data return an unsupported
local result; update types outside message/callback_query return 400. No update
is persisted, deduplicated or delivered. Durable atomic idempotency remains a
Phase 02 gate.

Deployment is intentionally manual and is not authorized by this PoC:

1. Confirm the Cloudflare account's plan, payment settings, and free allowance.
2. Configure a Worker spending limit in the dashboard before deployment.
3. Sign in locally using the official Wrangler login command.
4. From this directory, run `npm run deploy` only after owner authorization.
5. Verify the deployment URL, health endpoints, usage, and spend guardrails.

Do not add production secrets to source control. Free-tier limits are documented
in `docs/research/COST_FEASIBILITY.md`.
