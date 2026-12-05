# ADR-005: Free-only AI gateway

- **Status:** Accepted constraint; provider/model selection deferred.
- **Date:** 2026-11-30

## Context

The owner requires zero additional expenditure and has not authorized API
credits, billing, or paid fallback. Free tier availability, privacy terms,
quotas, tool support and model quality differ by provider and change over time.

## Decision

Use a provider-independent adapter boundary only when an approved provider is
verified. The gateway must enforce an exact free-model allowlist, reject unknown
or paid routes, cap calls/tokens/time, disable paid fallback and fail closed on
uncertain billing status. On quota exhaustion, use a deterministic response,
cache or transparent unavailability. Do not purchase credits to raise a free
quota.

## Consequences

Provider free access does not guarantee production quality or uptime. Gemini's
current free-tier terms include use of submitted content to improve products;
do not send CV content without explicit informed consent and privacy review.
No provider has been called or selected.

Sources: [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/),
[Gemini pricing and tiers](https://ai.google.dev/gemini-api/docs/pricing),
[OpenRouter limits](https://openrouter.ai/docs/api-reference/limits).
