# V3 data dictionary — initial logical definitions

**Status:** The Phase 02 identity/settings/update-claim subset is implemented
locally in `db/migrations/0001_phase02_identity.sql`; the remaining definitions
are proposed and illustrative until an approved migration defines them.

## Implemented local Phase 02 tables

| Table | Grain | Key fields | Ownership / sensitivity | Source and lineage |
|---|---|---|---|---|
| `app.users` | One internal account | `id uuid`, `created_at`, `status` | Private identity; backend-created | Resolved from a verified bot-scoped Telegram subject; no username stored |
| `app.telegram_subjects` | One numeric Telegram subject per bot | `bot_id`, `telegram_user_id`, `user_id`, `created_at` | Personal data; maps to one internal UUID | Webhook-authenticated numeric `from.id`; unique per bot |
| `app.user_settings` | One settings row per user | `user_id`, `locale`, `onboarding_status`, `onboarding_step`, `preferences jsonb`, `updated_at` | Private tenant data | Backend service writes after identity resolution; JSONB preferences are shallow-merged |
| `app.update_claims` | One claimed Telegram update per bot/owner/update ID | `bot_id`, `owner_user_id`, `telegram_update_id`, `status`, `attempt_count`, `lease_token`, `lease_expires_at`, `last_error`, timestamps | Operational/identity metadata; keyed by internal user | Atomic claim before processing; lease/token recovery; cascade on user deletion |

RLS is enabled with no policies; the local test owner bypasses RLS. Backend
ownership checks and the unique claim key are the tested controls. No
production RLS, pooling or Storage claim follows from this local schema.

## Proposed logical entities

The rows below describe the broader target model. The implemented `users` shape
is the `app.users` row above, not a separate production table.

| Dataset/entity | Grain | Key fields | Ownership / sensitivity | Source and lineage |
|---|---|---|---|---|
| `users` | One internal account | `id`, `created_at`, `status` | Private identity | Server-created mapping from verified Telegram subject |
| `job_sources` | One approved source configuration | `id`, `source_key`, `terms_reviewed_at`, `enabled` | Shared operational metadata | Owner-reviewed source permissions |
| `raw_jobs` (Bronze) | One source record version per fetch/hash | `source_id`, `external_id`, `source_url`, `fetched_at`, `published_at`, `content_hash`, `schema_version`, `pipeline_run_id`, `raw_payload` | Public/source data; subject to source terms and retention | Original source record; never overwrite within retention |
| `jobs` (Silver) | One canonical job version | `id`, `company_id`, `title`, `description`, `location`, `employment_type`, `first_seen_at`, `last_seen_at`, `version_hash` | Shareable only when source terms permit | Links to one or more `raw_jobs` |
| `job_skills` | One skill assertion per job/version | `job_id`, `skill_id`, `method`, `confidence`, `taxonomy_version` | Public derived metadata if permitted | Source text span/rule/model version |
| `resume_versions` | One immutable user-approved CV/profile version | `id`, `user_id`, `created_at`, `verification_state`, `content_hash` | Highly sensitive, tenant-private | User upload/manual entry; extracted facts link to evidence |
| `job_matches` | One score per user/job/CV/algorithm config | `user_id`, `job_id`, `job_version`, `resume_version_id`, `algorithm_version`, `config_hash`, `score`, `evidence`, `generated_at` | Private | Inputs and scoring provenance are required |
| `pipeline_runs` | One pipeline invocation | `id`, `pipeline_name`, `started_at`, `finished_at`, `status`, `code_version` | Operational metadata; no payloads | Run-level metrics |
| `source_checkpoints` | One cursor per source/stream | `source_id`, `cursor`, `updated_at`, `last_successful_run_id` | Operational metadata | Advance only after durable record persistence |
| `data_quality_results` | One rule evaluation per dataset/run | `rule_id`, `dataset_id`, `pipeline_run_id`, `evaluated_at`, counts, `severity`, `action` | Operational metadata; aggregate only | Rule execution result |
| `quarantine_records` | One invalid input record reference | `source_id`, `external_id`, `run_id`, `failure_reason`, `payload_ref`, `created_at` | May contain source data; access/retention restricted | Original lineage and validation error |
| `notification_outbox` | One intended delivery | `user_id`, `idempotency_key`, `payload_ref`, `status`, timestamps | Private; avoid sensitive payload copies | References selected Gold items |

Raw payload shape and storage types are source-specific and cannot be finalized
before source contracts and permissions are approved. Do not store provider
prompts or hidden reasoning in this dictionary.
