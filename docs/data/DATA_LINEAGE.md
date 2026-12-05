# V3 data lineage

**Status:** Proposed lineage design; no production lineage records exist.

## Required traceability

```text
Source + external ID
  → Bronze record (content hash, source URL, fetched/published times,
    schema version, pipeline run)
  → Silver canonical entity (transformation and taxonomy versions,
    all contributing source-record links)
  → Gold data product (selection/scoring rule version and source item IDs)
```

For each match, retain job ID/version, CV version, algorithm version, scoring
configuration hash, optional embedding model/version, component evidence and
generation time. For each digest, retain selected canonical item IDs and the
selection/ranking configuration. Do not retain full conversation or hidden
reasoning merely to create lineage.

## Field-level lineage examples

| Output attribute | Source / transformation | Evidence metadata |
|---|---|---|
| Canonical title | Source title → whitespace normalization; no semantic rewrite without versioned rule | Source record ID, transform version |
| Company | Source company string → reviewed alias/entity map | Original string, canonical company ID, mapping version |
| Skill | Job/CV text → taxonomy mapping or model extraction | Taxonomy/model version, confidence, supporting span/reference |
| Match score | Structured profile + job version → deterministic/hybrid scoring | CV version, job version, algorithm/config/model IDs |
| Digest membership | Eligible Gold items → user preference and ranking rules | Item IDs, rule/config version, generated time |

## Corrections and deletion

Source corrections create a new version or update the current canonical record
while retaining provenance according to approved retention. User deletion
removes private profile, CV, embeddings, matches, memory, tasks and notification
payloads according to approved policy; public source records are retained only
where permitted and no private user linkage remains. Backup deletion limitations
must be disclosed and validated before making deletion promises.
