# V3 zero-cost and quota feasibility

**Checked:** 2026-11-30. No services provisioned, billing enabled, payment
methods added, or provider calls made. Free allowances are not service-level
guarantees and may change.

| Service/capability | Current documented fact | Cost decision / limitation |
|---|---|---|
| Cloudflare Workers | Free currently lists 100,000 requests/day, 10 ms CPU/request, 128 MB memory. | Plausible light webhook/API; no paid upgrade/overage. Resource limits and account billing settings must be checked before deployment. |
| Workers AI | Free allocation 10,000 Neurons/day; usage above requires Workers Paid; some models require paid plan/credits. | Only account-verified free allowlist; hard stop, no paid fallback. |
| Cloudflare Queues | Free includes 10,000 operations/day; 24-hour retention. One normal delivery often consumes write/read/delete. | Candidate task runner; quotas may be inadequate for higher throughput or retries. Validate before reliance. |
| Supabase Free | Two projects; per-project DB 500 MB, Storage 1 GB, egress 5 GB; free project can pause for low activity. | Fits only a small personal prototype if usage fits. Pausing prevents uptime guarantee. No paid upgrade/overage. |
| GitHub Actions | Scheduled events can be delayed; public repo schedules may be disabled after inactivity. | CI/public source batch only; not webhook hosting, private CV processing, or durable job execution. |
| Gemini API | Certain models free; free-tier content may be used to improve products; access and quotas vary. | Privacy tradeoff makes real CV calls inappropriate without explicit consent and review. No billing link. |
| OpenRouter | Free-model quota currently documented as 20 RPM and 50 requests/day for accounts below purchase threshold; higher daily amount requires credits. | Never buy credits; treat lower quota as cap; verify key status. |
| Groq | Free plan with model-specific limits. | No fixed capacity promise; not approved without exact current quota/terms. |
| Telegram Bot API | HTTPS Bot API; default broadcast up to 30 messages/sec; paid broadcast beyond requires Stars. | Stay under normal free limits; disable Paid Broadcasts. Telegram backend hosting remains separate cost question. |
| FastMCP production | Local Python tests pass, but no free persistent authenticated Streamable HTTP runtime is verified. | Cloud-first production MCP feasibility remains unresolved. Do not use owner's laptop as server. |

## Conclusion

**Zero additional spend for local work and a bounded prototype is plausible. A
reliable, continuously available cloud system with AI and durable Python/MCP
hosting is not established.** Free tiers have pause, quota, account eligibility,
privacy, and availability limitations. The project can be designed to run
without the laptop, but the target stack's actual always-on behavior has not
been proven and cannot be promised under the present no-cost constraint.

Enforce: no payment method, billing activation, paid fallback, overage, or
automatic purchase; provider/model allowlists; request/token budgets; spend
limits where available; cache and deterministic fallback; clear quota exhaustion
messages. Reverify terms/pricing before provisioning. Values above are dated
facts, not a future guarantee.

Sources: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/),
[Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/),
[Queues pricing](https://developers.cloudflare.com/queues/platform/pricing/),
[Supabase billing](https://supabase.com/docs/guides/platform/billing-on-supabase),
[Supabase pausing](https://supabase.com/docs/guides/platform/free-project-pausing),
[GitHub scheduled workflows](https://docs.github.com/en/actions/using-workflows/events-that-trigger-workflows#schedule),
[Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing),
[OpenRouter limits](https://openrouter.ai/docs/api-reference/limits),
[Groq limits](https://console.groq.com/docs/rate-limits),
[Telegram Bot API](https://core.telegram.org/bots/api).
