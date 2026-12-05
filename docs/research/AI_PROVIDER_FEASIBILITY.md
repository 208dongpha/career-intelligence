# AI provider and free-only gateway feasibility

**Checked:** 2026-11-30. No provider account, key, model call, quota check, or
CV content was submitted.

| Candidate | Official evidence | V3 decision |
|---|---|---|
| Cloudflare Workers AI | Free allocation currently 10,000 Neurons/day; usage above requires Workers Paid. Some named models require paid plan/credits. | Candidate only for explicitly allowlisted eligible models; hard-stop at free allocation. No paid fallback. |
| Gemini API | Current pricing page advertises free tiers for certain models but says free-tier data may be used to improve products; model eligibility/limits vary. Some features/model tiers are paid only. | Sensitive CV text prohibited absent informed consent and data-term review. No billing linkage or paid model path. Account-specific limits unverified. |
| OpenRouter | Free variants have request caps (current docs show <10 credits purchased: 20 RPM/50 requests daily; higher daily quota is associated with buying credits). Account balance may also block requests. | Free-only candidate is conditional; do not purchase credits to raise quotas. Verify free account/key behavior and enforce model ID allowlist. |
| Groq | Free plan and model-specific limits are documented but account/model capacities vary. | Candidate, not approved until exact model, quotas, privacy terms and cost behavior are verified. |
| Local inference | No embedding/LLM execution benchmark in this repo; hardware and laptop uptime cannot be production assumptions. | No current production choice. |

**Gateway safeguards:** exact free-model allowlist; reject unknown/paid model IDs;
disable billing/fallback routing; request/token/context/time limits; rate caps;
cache only with privacy-safe keying; circuit breaker; usage monitoring; return a
transparent deterministic or unavailable response on exhaustion. Treat every
provider's free terms as subject to change. AI Gateway is a routing abstraction,
not evidence that underlying inference is free.

**Conclusion:** Zero additional cost is possible only for bounded use on a
verified free tier, and cannot be guaranteed for continuous AI service. Provider
availability, model capability/tool calls, Vietnamese quality and data privacy
remain untested. See ADR-006.

Sources: [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
(modified 2026-11-18),
[Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing),
[Gemini terms](https://ai.google.dev/gemini-api/terms),
[OpenRouter limits](https://openrouter.ai/docs/api-reference/limits),
[Groq rate limits](https://console.groq.com/docs/rate-limits).
