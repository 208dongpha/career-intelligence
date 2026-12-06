# ADR-003: Telegram identity and database authorization

- **Status:** Partially implemented in the local/synthetic Phase 02 slice;
  production database access method and cloud verification remain open.
- **Date:** 2026-11-30; local Phase 02 evidence 2026-12-06.

## Context

MVP uses Telegram identity without public registration or a Supabase Auth
requirement. Supabase service-role access bypasses RLS. A model/tool argument,
Telegram username, or user-submitted identifier cannot be trusted to select a
tenant.

## Decision

On each webhook request: validate Telegram's secret-token header; accept a
private chat; derive numeric `from.id` from the validated update; enforce an
owner allowlist; map to an internal UUID in backend-owned storage; then
authorize every record access with that UUID. The LLM never chooses identity.
Store external subject mapping as unique and avoid username-based auth.

The local Phase 02 implementation follows this order. `app.telegram_subjects`
is unique on `(bot_id, telegram_user_id)` and maps to a backend-created UUID;
settings/onboarding reads, writes and deletion assert the actor UUID equals the
target UUID before querying. A durable update claim keyed by
`(bot_id, owner_user_id, telegram_update_id)` is acquired after those checks and
before the local handler. The tests use two synthetic identities and deny
cross-user access; they do not establish production database roles or pooling.

Database access method is **not finalized**. If using service-role credentials,
backend ownership checks are mandatory and RLS is not the primary security
boundary. Before multi-user access, test whether a narrow database function or
transaction-scoped trusted context can enforce ownership with the selected
connection/pooling mode. Never trust client-settable session claims.

## Consequences and verification

Require negative tests for missing/invalid webhook token, group chat,
unallowlisted ID, wrong owner, cross-user reads/writes, duplicate update and
deletion. Audit logs contain identifiers and outcome only, not CV/message
payloads. The Phase 02 local suite covers those webhook negatives, two-user
settings denial, deletion, concurrent claims, restart persistence, lease
recovery and stale-token rejection. Real Telegram identity, Supabase
connectivity, a non-owner database role, pooling and production RLS were not
tested.

Sources: [Telegram setWebhook](https://core.telegram.org/bots/api#setwebhook),
[Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security),
[Supabase API keys](https://supabase.com/docs/guides/api/api-keys).
