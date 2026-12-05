# V3 data dictionary — initial logical definitions

**Status:** Proposed logical definitions only; no V3 domain schema is deployed.
Names and types are illustrative until an approved migration defines them.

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
