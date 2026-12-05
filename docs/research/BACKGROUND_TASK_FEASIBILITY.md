# Background task feasibility

**Checked:** 2026-11-30. No cloud runner or task recovery path was exercised.

| Candidate | What is known | Status / gap |
|---|---|---|
| Worker `waitUntil()` | Can extend a request-associated task for up to 30 seconds; execution remains tied to Worker lifecycle. | Suitable only for short best-effort follow-up, not durable CV/repo/paper work. |
| Cloudflare Queues | Current pricing page documents 10,000 operations/day on Workers Free, 24-hour message retention; one message commonly incurs write/read/delete operations. Queue consumers have platform limits. | Most promising Worker-native candidate; must verify account eligibility, price/billing controls, delivery/retry/DLQ semantics and measured workload. Not tested/deployed. |
| Workers Cron Triggers | Free plan documents five triggers/account; execution limits apply. | Schedule is not a durable task system; cron overlap/recovery and free CPU constraints need testing. |
| GitHub Actions | Scheduled workflows are delayed/best-effort and may be disabled after prolonged inactivity in public repositories. | Suitable for public-source batch pipelines and CI, not interactive tasks, private CVs, or always-on serving. Existing workflow is gated/design-only. |
| Supabase task table | Stores state but does not itself execute work. Edge Functions/cron require invocation mechanism and quota review. | Not a runner by itself. |

**Provisional recommendation:** first validate Cloudflare Queues in an isolated,
synthetic local/emulator experiment and then, only with approval, a free-account
cloud test with spend controls. If unavailable, defer long-running features;
never report a Postgres row or GitHub schedule as an operational queue. Task
states, leases, idempotency, retry caps and ownership are requirements, not
current implementation.

Sources: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/),
[Queues pricing](https://developers.cloudflare.com/queues/platform/pricing/),
[GitHub scheduled workflows](https://docs.github.com/en/actions/using-workflows/events-that-trigger-workflows#schedule),
[GitHub Actions inactivity](https://docs.github.com/actions/using-workflows/disabling-and-enabling-workflows).
