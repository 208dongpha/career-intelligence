# ADR-002: Telegram-first interface

- **Status:** Accepted architecture direction.
- **Date:** 2026-11-30

## Context

Career Intelligence needs a low-friction personal interface without making the
interface itself the data or AI platform. The local Hono Worker is a synthetic
webhook proof of concept, not a functioning bot.

## Decision

Telegram Bot API is the primary interface. Use grammY + TypeScript on a
webhook-based Cloudflare Worker/Hono backend as the target. A future Telegram
Mini App is deferred until core bot workflows stabilize.

## Consequences

- Use Telegram numeric ID only after webhook secret validation, private-chat
  enforcement and owner allowlist. Username is not an identity key.
- Telegram bots are not end-to-end encrypted. CV/document handling needs
  specific consent and minimization.
- Cloudflare and grammY compatibility, webhook delivery, quotas and operational
  availability remain unverified. This ADR does not authorize deployment.

## Evidence

Project requirements; local Worker evidence in `apps/worker/`; official
[Telegram Bot API](https://core.telegram.org/bots/api) and
[Cloudflare limits](https://developers.cloudflare.com/workers/platform/limits/).
