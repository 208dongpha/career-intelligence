# V3 data quality rules

**Status:** Initial proposed rules and gate behavior; not yet executed or
persisted. Thresholds below are provisional starting points and must be
approved against real source contracts before production.

| Rule ID | Dataset | Dimension | Proposed check / threshold | Severity | Failure action |
|---|---|---|---|---|---|
| `SRC-001` | Source envelope | Completeness | 100% have source ID, fetched time, run ID, schema version | Blocking | Reject envelope |
| `JOB-001` | Canonical job | Validity | Non-empty title and source URL; timestamp parseable | Blocking | Quarantine record |
| `JOB-002` | Canonical job | Uniqueness | No duplicate source identity within a source snapshot after upsert | Blocking | Deduplicate; quarantine collision |
| `JOB-003` | Canonical job | Freshness | Source fetched within source-specific freshness SLO | Warning | Mark stale; suppress digest if policy says so |
| `JOB-004` | Canonical job | Referential integrity | Every canonical row has >=1 valid source link | Blocking | Prevent publication |
| `JOB-005` | Canonical job | Consistency | `updated_at >= published_at` when both are present | Warning | Preserve source values; flag review |
| `SKILL-001` | Skill assertions | Validity | Skill ID exists in active taxonomy version | Blocking | Quarantine assertion |
| `MATCH-001` | Match result | Completeness | Input versions, algorithm version and generated time present | Blocking | Do not publish result |
| `RUN-001` | Pipeline metrics | Schema conformity | Counts are non-negative; failed + passed <= evaluated | Blocking | Reject metric event |

Every evaluation record should contain rule ID, dataset ID, pipeline run ID,
timestamp, evaluated/passed/failed records, failure ratio, severity and action.
Quality gates must be explicit: warnings remain visible; blocking failures stop
only dependent publication, not independent sources. Real thresholds are
unverified until measured and reviewed.

Phase 03 target: implement the reusable rule catalog independently of
orchestration, then expose the same stable rule IDs and results as Dagster
Asset Checks. Asset Checks do not replace persisted quality results, lineage,
or source-specific quarantine behavior. No Dagster integration exists today.

Required synthetic test fixtures: missing required fields, invalid timestamps,
malformed source response, duplicate identities, unknown taxonomy term, broken
lineage, schema-version mismatch, and all-valid baseline. No benchmark or
production quality result is claimed.
