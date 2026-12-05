# ADR-003: Telegram identity and database authorization

- **Status:** Proposed security boundary; implementation requires review/tests.
- **Date:** 2026-11-30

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

Database access method is **not finalized**. If using service-role credentials,
backend ownership checks are mandatory and RLS is not the primary security
boundary. Before multi-user access, test whether a narrow database function or
transaction-scoped trusted context can enforce ownership with the selected
connection/pooling mode. Never trust client-settable session claims.

## Consequences and verification

Require negative tests for missing/invalid webhook token, group chat,
unallowlisted ID, wrong owner, cross-user reads/writes, duplicate update and
deletion. Audit logs contain identifiers and outcome only, not CV/message
payloads. Real Telegram identity and Supabase connectivity were not tested.

Sources: [Telegram setWebhook](https://core.telegram.org/bots/api#setwebhook),
[Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security),
[Supabase API keys](https://supabase.com/docs/guides/api/api-keys).
