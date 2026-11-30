# Free-tier and cost feasibility

**Checked:** 2026-11-30. Published quotas are ceilings/terms, not a capacity guarantee. No accounts, paid plans, payment methods, or cloud resources were created.

## Platform matrix

| Service | Official free allowance / terms observed | Zero-cost risk and decision |
|---|---|---|
| Cloudflare Workers | Free tier: 100,000 requests/day and 10 ms CPU/request; 128 MB memory. | Suitable candidate for light REST/control-plane work, not yet load-tested. Avoid enabling/pay-as-you-go subscriptions. |
| Cloudflare Workers AI | 10,000 Neurons/day free allocation. Exceeding it prompts plan upgrade; paid usage costs money. | Optional candidate only with hard quota/kill switch; per-model availability and embedding quality untested. |
| Supabase | Free: 2 projects, 500 MB database/project, 1 GB file storage, 5 GB uncached + 5 GB cached egress, 500,000 Edge Function invocations; free projects may pause after 7 days of low activity. | **Not sufficient to guarantee always-available backend**; manual resume may be needed. Configure no paid overage/upgrade and monitor usage. Current page describes overage on paid plans; no commitment to enable it. |
| GitHub Actions | Standard GitHub-hosted runner usage is free for public repositories. Scheduled runs in public repos are disabled after 60 days without repo activity. | Batch jobs only, not an interactive server. Job scheduling is best-effort and inactivity threatens 30-minute cadence. Protect against public repository secrets/data exposure. |
| Expo EAS | Current Expo pricing page lists 15 iOS and 15 Android builds/month, low-priority queue, and 60 minutes Workflows on Free. | Cloud build can be free within quotas, but iOS installable internal/ad-hoc distribution needs paid Apple Developer Program per Expo's iOS distribution docs. Thus Expo free build does not remove Apple's cost blocker. |
| Apple account | Free account supports personal-device development through Xcode; Apple indicates provisioning profiles expire after 7 days. | Owner's Windows machine cannot run Xcode. Windows + free Apple account + Expo cloud build → installable sideloaded IPA has **not** been verified and is likely blocked by signing/distribution requirements. |
| OpenRouter | `:free` model variants: 20 RPM; 50 requests/day for accounts with <10 credits purchased, 1,000/day after purchasing at least $10 credits. | Keep under free cap without purchases. Model availability varies; do not rely on paid fallback. Account negative balance can block free-model requests. |
| Gemini API | Free usage tier exists for eligible active projects; per-model limits vary and are visible in AI Studio; linking billing account is required for Tier 1 and higher. | Do not link billing. Exact model quotas and eligibility for an owner account are not checked; verify before use and hard-disable paid tiers. |
| Groq | Official service has a $0 Free plan and model-specific limits. | Current exact free limits depend on model/account and were not successfully captured; not approved as a dependency until verified against account UI/docs. |
| FastMCP Python runtime | Local Python 3.12 works. No remote provider verified for authenticated Streamable HTTP and durable zero-cost availability. | Production hosting remains unresolved; no laptop-as-server. |
| Google APIs | API limits and OAuth require a configured Google Cloud project; Workspace quotas/pricing terms may change and some higher tiers require billing. | Do not turn on billing. Gmail/Calendar setup, OAuth review, and consent scopes not tested. Manual tracker must work without integrations. |

## Capacity scenarios (not cost promises)

| Users | Cloudflare Workers | Supabase | AI | Scheduling / operations |
|---:|---|---|---|---|
| 1 | Likely within free request allocation for a light API; CPU and DB workloads unmeasured | May fit storage quotas; project pause is an availability blocker | Free-tier availability is finite and model-specific | Public Actions can serve batch tasks but are not reliable always-on infrastructure |
| 10 | Unmeasured; test concurrency and daily request/CPU budgets | Unmeasured database/storage/egress; pause risk remains | Shared provider quotas and per-user fairness require control | Source quotas and collection frequency likely dominate |
| 100 | Cannot certify without workload test; avoid assuming free capacity | 500 MB DB / 1 GB storage and egress may be limiting | Shared free quotas cannot be promised to many users | 30-minute collections and twice-daily radar need measured source/provider budgets |
| 1,000 | No claim of free feasibility | No claim of free feasibility | No claim of free feasibility | Requires explicit capacity design; out of scope and likely not free |

## Financial guardrails

- Never add a payment method, opt into a paid plan, set up paid fallback, or allow overage.
- Use documented provider-level hard caps where available, plus application budgets and kill switches.
- Quota exhaustion degrades to cache/deterministic response/defer; it does not trigger paid routing.
- Recheck provider pricing, terms, billing behavior, and quotas immediately before provisioning.
- The personal product cannot currently meet the combined guarantees of independent always-on service + free iOS sideload distribution based on evidence gathered here.

## Official references

- [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- [Supabase free-plan quotas and billing](https://supabase.com/docs/guides/platform/billing-on-supabase)
- [Supabase free-project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
- [GitHub Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage)
- [GitHub scheduled workflows](https://docs.github.com/en/actions/using-workflows/events-that-trigger-workflows)
- [Expo pricing](https://expo.dev/pricing)
- [Expo iOS internal distribution](https://docs.expo.dev/build/internal-distribution/)
- [Apple membership comparison](https://developer.apple.com/support/compare-memberships/)
- [OpenRouter limits](https://openrouter.ai/docs/api-reference/limits)
- [Gemini API rate limits](https://ai.google.dev/gemini-api/docs/rate-limits)
- [Groq rate limits](https://console.groq.com/docs/rate-limits)
- [Google Workspace quota tiers](https://developers.google.com/workspace/guides/quota-usage-tiers)
