# Career Intelligence V3 — logical data model

**Status:** Phase 02 local identity/settings/update-claim subset is implemented
in `db/migrations/0001_phase02_identity.sql` and tested against local PostgreSQL
16. The broader model below remains provisional; production Supabase schema,
RLS policies, pooling, backup and private Storage are not implemented.

## Modeling principles

- Use PostgreSQL as source of truth; pgvector only where measured retrieval
  benefit justifies the storage and operational cost.
- Every user-owned row carries `user_id` (internal UUID) with foreign keys and
  ownership-aware unique constraints. Derive identity server-side from a
  webhook-authenticated Telegram ID and owner allowlist.
- Do not store Telegram username as identity. Store numeric platform ID as a
  unique external subject mapping; protect it as personal data.
- Public-source content is globally shareable only when source terms permit;
  user profile, CV, feedback, tracker, memory and conversations are tenant data.
- Service-role DB credentials bypass Supabase RLS. Backend ownership checks are
  mandatory; RLS is defense-in-depth only if the request identity is securely
  propagated using a verified DB mechanism.
- Delete user data in dependency order, including Storage objects, embeddings,
  cached content, derived profiles, tasks/outbox and references; define backup
  deletion limitations before making retention promises.

## Implemented local Phase 02 subset

| Entity | Implemented shape | Constraints and ownership |
|---|---|---|
| `app.users` | `id uuid` default `gen_random_uuid()`, `created_at`, `status` (`active`/`deleted`) | Internal UUID is backend-derived; no Telegram username. |
| `app.telegram_subjects` | `bot_id bigint`, `telegram_user_id bigint`, `user_id uuid`, `created_at` | Primary key `(bot_id, telegram_user_id)`; unique `(bot_id, user_id)`; cascade on user deletion. Numeric subject is personal data. |
| `app.user_settings` | `user_id uuid` primary key, `locale` (`en`/`vi`), `onboarding_status`, `onboarding_step`, `preferences jsonb`, `updated_at` | One row per user; JSONB must be an object; cascade on user deletion. Onboarding supports pending/in-progress/skipped/completed and resumable steps. |
| `app.update_claims` | `(bot_id, owner_user_id, telegram_update_id)` primary key, `status`, `attempt_count`, `lease_token`, `lease_expires_at`, `last_error`, timestamps | `processing`/`completed`/`failed`; local 30-second lease and three-attempt bound; completion/failure requires the current lease token; cascade on user deletion. |

RLS is enabled on these tables with no policies. The local harness connects as
the table owner, which bypasses RLS; backend ownership checks are the tested
boundary. A production design still needs a non-owner DB role, policies or
trusted transaction context, and negative tests through the actual pooled
connection before RLS can be claimed. See
[`phase02-local-data-model.dbml`](../diagrams/phase02-local-data-model.dbml).

## Progressive logical entities

| Domain | Candidate entities | Principal relationships and constraints |
|---|---|---|
| Identity | `users`, `user_settings`, `privacy_consents`, `career_preferences`, `technology_interests` | One user to many preferences/consent events; unique Telegram subject; consent history is append-only or explicitly versioned. |
| Career profile | `resumes`, `resume_versions`, `resume_skills`, `resume_experiences`, `resume_projects`, `resume_education`, `resume_certifications`, `skills_taxonomy` | User owns resumes; version belongs to resume; extracted facts link to version and carry provenance/confidence/verification state. |
| Job ingestion | `job_sources`, `raw_jobs`, `jobs`, `companies`, `job_source_links`, `job_skills`, `job_embeddings` | Source item unique by `(source_id, source_record_id)` where available; otherwise content hash/source URL policy; preserve raw lineage and canonical URL. |
| Matching | `job_matches`, `matching_feedback` | Match belongs to user, job and resume version; unique `(user_id, job_id, resume_version_id, algorithm_version)`; store component evidence and algorithm version. |
| Technology | `tech_sources`, `raw_tech_items`, `tech_items`, `tech_topics`, `tech_item_topics`, `repositories`, `research_papers`, `tech_embeddings`, `tech_rankings`, `daily_digests`, `research_analyses` | Canonical item deduped by stable external ID/URL; per-user ranking/digest are user-owned; analysis points to item/content hash and model/prompt version. |
| Agent | `conversations`, `messages`, `memory_entries`, `memory_embeddings`, `agent_runs`, `tool_executions`, `ai_cache`, `ai_usage` | User owns private records; run owns tool executions; never persist hidden chain-of-thought; cache keys must prevent cross-user leakage. |
| Career tracking | `applications`, `application_events`, `interviews`, `interview_sessions`, `interview_answers`, `learning_roadmaps`, `learning_tasks`, `saved_items`, `user_feedback` | Application references user and optionally a job/resume snapshot; status events append with actor/time; interview dates are manually entered. |
| System | `pipeline_runs`, `ingestion_logs`, `source_checkpoints`, `data_quality_results`, `dead_letter_records`, `background_tasks`, `notification_outbox`, `notification_history`, `processed_updates`, `audit_logs` | Idempotency keys unique within operation/tenant; tasks/outbox carry owner and state; audit logs avoid raw sensitive payload. |
| Evaluation | Versioned synthetic datasets, labels, runs and metrics | No real CVs or production data in public fixtures; retain model, prompt, source and algorithm versions for reproducibility. |

## Core cardinalities

```mermaid
erDiagram
  USER ||--o{ RESUME : owns
  RESUME ||--o{ RESUME_VERSION : versions
  RESUME_VERSION ||--o{ RESUME_SKILL : extracts
  USER ||--o{ JOB_MATCH : receives
  JOB ||--o{ JOB_MATCH : matched
  RESUME_VERSION ||--o{ JOB_MATCH : evaluated
  USER ||--o{ APPLICATION : tracks
  JOB o|--o{ APPLICATION : references
  APPLICATION ||--o{ APPLICATION_EVENT : history
  USER ||--o{ MEMORY_ENTRY : owns
  USER ||--o{ BACKGROUND_TASK : owns
  USER ||--o{ NOTIFICATION_OUTBOX : receives
  JOB_SOURCE ||--o{ RAW_JOB : ingests
  RAW_JOB o|--o| JOB : canonicalizes
```

The ERD shows intended relationships only. Exact optionality, uniqueness,
delete behavior and type definitions must be finalized with the migration that
introduces each domain.

## Candidate integrity and index rules

- Unique external source identity where source provides a stable ID; preserve
  multiple source links for one canonical job.
- Unique Telegram update processing key; unique notification idempotency key.
- Foreign keys for all ownership links; use `ON DELETE CASCADE` only for
  dependent private records after deletion behavior review. Preserve
  application/job snapshots needed for user records if public source rows expire.
- B-tree indexes for user/time/status lookup; composite `(user_id, created_at,
  id)` for cursor pagination; unique indexes for idempotency/upsert.
- PostgreSQL full-text search before adding external search infrastructure.
- Exact vector search initially; evaluate HNSW only with dataset and latency
  evidence.

## Retention proposal (unapproved)

Raw source records 7 days; jobs/technology items 90 days; pipeline/tool logs 14
days; AI cache 7–30 days; notification history 30 days; conversations 30 days
configurable; user CV/profile, applications, saved items and explicitly approved
memory until deletion. Retention must preserve user-owned snapshots and record
the provenance needed for explanations. Verify actual Supabase quotas, backup
behavior and storage consumption first.

## Progressive implementation

Do not create all proposed schemas/tables up front. Phase 02 added only
identity, settings/onboarding and durable update claims locally, with migration
replay, ownership checks, cascade deletion and claim-recovery tests. Add a
domain table in the phase that first exercises it; do not treat this local
subset as approval for later domains or production RLS.
