# Cloudflare Workers feasibility

**Checked:** 2026-11-30. Existing local Hono health/webhook Worker is tested;
no Cloudflare account, deployment, real Telegram webhook delivery, DB binding
or spend controls were tested.

Official limits page currently documents Workers Free at 100,000 requests/day,
10 ms CPU per request, 128 MB memory and 50 subrequests/request; CPU and body
limits are distinct from elapsed network wait. `waitUntil()` extends work only
up to 30 seconds after response/disconnect and is not durable task storage.
Workers support HTTPS handlers; the existing Hono PoC returns local health,
readiness and 404 responses plus a synthetic Telegram webhook auth/allowlist
route.

**Fit:** light webhook validation, routing, API calls and deterministic business
logic are plausible. Python libraries and CPU-heavy document parsing/embedding
are not assumed to run in a standard JS Worker. The 10 ms free CPU cap and
external connection/subrequest quotas need workload tests. Cloudflare Queues
may offer a free allocation, but pricing, retention, account eligibility and
full producer/consumer recovery must be checked before relying on it.

**Cost conclusion:** candidate for free control plane, not a zero-risk guarantee.
Do not enable Workers Paid, billing or overage. Check account plan/spend settings
before any deployment; none has been made.

**Evidence:** Existing local PoC/test evidence is in
`apps/worker/README.md`, `apps/worker/test/index.test.ts`, and
`docs/review/PHASE_01_V3_REPORT.md`. Cloud behavior, free-plan account constraints,
Telegram adapter correctness and load are not verified.

Sources: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
(modified 2026-11-25),
[Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/),
[Execution context / waitUntil](https://developers.cloudflare.com/workers/runtime-apis/context/#waituntil),
[Queues pricing](https://developers.cloudflare.com/queues/platform/pricing/).
