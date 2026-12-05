# Telegram Bot feasibility

**Checked:** 2026-11-30 (historical). **Status at that check:** Documented
capability; no bot token, live webhook, grammY integration, or cloud endpoint
tested. See the Phase 01 update below for later local evidence.

| Question | Evidence / finding | Status |
|---|---|---|
| Bot transport | Telegram Bot API is HTTPS; updates arrive via mutually exclusive `getUpdates` polling or `setWebhook`; pending updates are not kept longer than 24 hours. | Documented |
| Webhook validation | `setWebhook` supports a configured `secret_token`, delivered as `X-Telegram-Bot-Api-Secret-Token`. Validate it using constant-time comparison where practical before processing. | Documented; not locally tested |
| Serverless fit | HTTPS webhook is compatible in shape with a Worker request handler; grammY supports webhook adapters, but a grammY + Hono + Workers combination is not tested here. | Unverified integration |
| User identity | Use `from.id` from a validated update, private chat check, owner allowlist and internal UUID mapping. Username is mutable and is not identity. | Proposed; no identity integration |
| Duplicate/retry | Persist/update-deduplicate `update_id` before side effects; Telegram may retry webhook delivery after non-2xx responses. Idempotency not implemented/tested. | Required |
| Privacy | Telegram bot conversations are not end-to-end encrypted. CVs and private profile data need consent, minimization, retention and deletion controls. | Documented product risk |
| Cost | Bot API itself has no paid hosting entitlement for backend. Normal bot messaging has free rate limits; Paid Broadcasts are explicitly chargeable and prohibited. | No account-specific test |
| Interaction | Commands, inline keyboards and callback queries support requested interaction styles. Long-running work must be acknowledged quickly and handled by a durable runner. | Documented capability |

> **Phase 01 update (2026-12-05):** a local/synthetic Hono Worker now invokes
> grammY `bot.handleUpdate` with synthetic bot info/token after configuration,
> timing-safe secret, 64 KiB body, private-chat and owner checks. `/start`,
> `/help` and the allowlisted `menu:help` callback are routed locally; Telegram
> API/network, reply/send, `answerCallbackQuery` and production delivery are not
> used. No live Telegram token/webhook, Workers deployment, durable idempotency
> or replay protection was tested.

**Conclusion:** Telegram is a reasonable interface direction, but V3's secure
webhook, live grammY Worker adapter, owner authorization, replay/idempotency and
operations remain unverified. A live bot setup requires owner-provided
credentials and approval; do not request tokens in chat or create a public
webhook without separate approval.

Sources: [Telegram Bot API — getting updates and webhooks](https://core.telegram.org/bots/api#getting-updates),
[setWebhook](https://core.telegram.org/bots/api#setwebhook),
[Telegram Bot FAQ: encryption](https://core.telegram.org/bots/faq#are-bots-allowed-to-read-messages).
