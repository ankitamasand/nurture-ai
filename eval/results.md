# Retrieval eval results

Scores are averages over the 11 labelled questions. Each question is about 9% of a score, so changes under ~0.05 are usually one question moving: check the per-question results.

| Date | Change | Hit@5 | P@5 | R@5 | MRR | Routing | Notes |
|---|---|---|---|---|---|---|---|
| 2026-12-27 | Exp 2a: vector search only, no prefixes (v2) | 0.818 | 0.582 | 0.567 | 0.712 | 0.882 | Stage-1 baseline (--no-rerank) |
| 2026-12-27 | Exp 2b: vector search only, Nomic prefixes (v3) | 0.909 | 0.582 | 0.658 | 0.773 | 0.882 | Mostly q11 (sharing chunk found at rank 2) |
| 2026-12-27 | Exp 2: full pipeline, Nomic prefixes (v3) | 0.909 | 0.691 | 0.718 | 0.864 | 0.882 | Kept. q07 trap fixed (MRR 0.33 → 1.0), q09 found at rank 2, q05 all relevant. q11's stage-1 gain lost after rerank |