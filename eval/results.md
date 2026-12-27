# Retrieval eval results

Scores are averages over the 11 labelled questions. Each question is about 9% of a score, so changes under ~0.05 are usually one question moving: check the per-question results.

| Date | Change | Hit@5 | P@5 | R@5 | MRR | Routing | Notes |
|---|---|---|---|---|---|---|---|
| 2026-12-27 | Baseline (labels corrected) | 0.818 | 0.545 | 0.585 | 0.773 | 0.882 | q09, q11 content gaps; q16, q17 routing misses |
| 2026-12-27 | Exp 1: contextual chunk headers | 0.818 | 0.618 | 0.627 | 0.758 | 0.882 | Kept. MRR dip is q07 only ("listening" in header strengthens the trap). q03: all 5 chunks from AAP (low source diversity) |