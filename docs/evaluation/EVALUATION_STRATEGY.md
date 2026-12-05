# V3 reproducible evaluation strategy

**Status:** Evaluation plan only. No V3 benchmark result is claimed.

## Reproducibility contract

Keep synthetic fixtures, dataset descriptions, split rules, labels, evaluation
code and configuration in version control. Record code commit, data version,
algorithm/model/prompt version, random seed, runtime, command, denominators and
raw aggregate result. Never commit real CVs, private messages, provider secrets
or production data. Report negative and inconclusive results.

## Data Engineering measures

| Area | Measure |
|---|---|
| Ingestion | Records/sec, source latency, pagination completeness, retry count |
| Idempotency | Output changes across repeated identical runs; duplicate insertion rate |
| Deduplication | Precision/recall on labeled exact and semantic duplicate pairs |
| Quality | Completeness/validity/uniqueness/consistency/freshness and rule failures |
| Transform | Rows/sec and total pipeline duration by task |
| Query/storage | Query latency by query class; bytes/row and storage growth |
| Recovery | Checkpoint behavior and data loss/duplication under injected failure |

## AI Engineering measures

| Area | Measure |
|---|---|
| Retrieval | Precision@K, Recall@K, NDCG@K against versioned relevance labels |
| Extraction/classification | Precision, recall, F1 and confusion matrix |
| Matching | Ranked relevance metrics and human-reviewed explanation accuracy |
| Agent | Intent, tool-selection, argument validity, task completion, unsupported-claim rate |
| Grounding | Claim-level support rate against cited source records |
| Runtime | Latency, token use, error class, circuit-breaker/cache behavior |
| MCP | Contract correctness and protocol overhead measured separately from model latency |

## Baselines and ablations

Compare deterministic metadata/full-text matching against hybrid retrieval.
Ablate embeddings, personalization, memory, planning and verification one at a
time. Use identical splits and query sets; do not tune on the held-out set.
Select thresholds before final evaluation where practical.

## Result reporting template

```text
Experiment ID:
Dataset/version and synthetic or approved status:
Code/config/model/prompt version:
Command and environment:
Baseline:
Metric, numerator/denominator, result:
Uncertainty/limitations:
Negative results:
Artifacts:
```

No evaluation dataset, metric, or result has yet been produced for V3. Future
reports must distinguish local synthetic evidence from cloud/production data.
