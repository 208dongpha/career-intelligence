# V3 data contracts

**Status:** Initial proposed contracts, not implemented schemas or approved
source permissions. Contracts become enforceable only with code and tests.

## Source record envelope

Required fields: `source_id`, `source_url`, `external_record_id` (or documented
fallback identity), `fetched_at` (UTC), optional `published_at` (UTC),
`content_hash`, `schema_version`, `pipeline_run_id`, and permitted raw
representation. Hash a documented canonical representation. Preserve the
original source URL and source-specific identifier. Do not treat a URL supplied
by a user as authorization to fetch it.

## Canonical job / technology item

- Stable internal ID and version/content hash.
- At least one source lineage link.
- Normalized timestamps and explicit unknown/null values.
- Company, role, location, skill/topic normalization carries rule/taxonomy
  version and confidence where inferred.
- Store source attribution and terms/retention class.
- Exact duplicates are idempotently merged without losing source links.
- Semantic duplicate merge is not allowed until validated against labeled
  examples and reversible evidence is retained.

## Matching result

Required provenance: user ID, job ID and version, CV/profile version,
algorithm/scoring configuration version, embedding model version when used,
generation timestamp, component scores and evidence references. A stale input
version invalidates or marks the result stale; do not silently overwrite the
historical explanation.

## Pipeline and quality records

Every pipeline/task record has a run ID, task/source identity, timestamps,
status, attempt count and bounded error classification. Quality result requires
rule ID, dataset ID, run ID, evaluation timestamp, evaluated/passed/failed
counts, failure ratio, severity and action taken. Never populate observed
metrics with planned values or fixtures.

## Failure contract

Invalid records go to a restricted quarantine with stable failure reason and
source lineage. Retryable transport failures do not advance checkpoint.
Non-retryable schema/permission failures are surfaced and isolated to the
source/task. Dead-letter records have bounded payload retention and access.
