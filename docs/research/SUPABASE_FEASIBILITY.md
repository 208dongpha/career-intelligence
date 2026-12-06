# Supabase feasibility

**Checked:** 2026-11-30. No project, credentials, schema application, Storage
upload, RLS test, or pgvector query was used.

Supabase Free currently documents two free projects, 500 MB database per
project, 1 GB Storage, 5 GB egress, and 500,000 Edge Function invocations. Free
projects may pause for low activity; this defeats any guaranteed always-on
claim. Quotas and account billing rules must be rechecked before provisioning.
A local PostgreSQL 16 Phase 02 schema exists, but no Supabase project, schema
application or database integration has been implemented.

**Access/ownership:** Telegram-verified Worker derives internal UUID; all
private operations must scope and authorize against it. Supabase service-role
keys bypass RLS, so backend checks remain mandatory. RLS needs a verified
per-request identity propagation method; a client-settable user ID or
service-role-only RPC is not isolation. ADR-003 keeps exact DB auth pattern
provisional pending design and tests.

**Storage/vector:** Private Storage and pgvector are target candidates. Validate
document limits, quotas, backup/deletion semantics, vector extension/operations,
connection pooling and region/network latency. No full V3 tables are proposed
for immediate creation.

**Phase 02 update (2026-12-06):** a local PostgreSQL 16 schema enables RLS with
no policies and relies on service-level ownership checks; the local `postgres`
owner bypasses RLS. This is not Supabase RLS evidence. Supabase connectivity,
non-owner roles/policies, pooling, Storage, backup and pgvector remain
unverified.

**Conclusion:** suitable candidate for a personal prototype under quotas, but
free plan pause risk means neither availability nor cloud-first continuous
operation is guaranteed. Retaining Free is not equivalent to production SLA.

Sources: [Supabase billing and quotas](https://supabase.com/docs/guides/platform/billing-on-supabase),
[free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing),
[RLS](https://supabase.com/docs/guides/database/postgres/row-level-security),
[service-role keys](https://supabase.com/docs/guides/api/api-keys).
