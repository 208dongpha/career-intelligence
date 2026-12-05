# Career Intelligence V3 — logical data model

**Status:** Provisional design; validate ownership, privacy, deletion and free
storage capacity before migrations. No domain schema is implemented by this
document.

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

Do not create all proposed schemas/tables up front. Phase 02 should add identity
and settings only after Phase 01 approval. Add a domain table in the phase that
first exercises it, with migration tests, ownership checks and deletion rules.
