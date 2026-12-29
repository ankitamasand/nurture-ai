# Retrieval eval results

Scores are averages over the 11 labelled questions. Each question is about 9% of a score, so changes under ~0.05 are usually one question moving: check the per-question results.

| Date | Change | Hit@5 | P@5 | R@5 | MRR | Routing | Notes |
|---|---|---|---|---|---|---|---|
| 2026-12-27 | Exp 2a: vector search only, no prefixes (v2) | 0.818 | 0.582 | 0.567 | 0.712 | 0.882 | Stage-1 baseline (--no-rerank) |
| 2026-12-27 | Exp 2b: vector search only, Nomic prefixes (v3) | 0.909 | 0.582 | 0.658 | 0.773 | 0.882 | Mostly q11 (sharing chunk found at rank 2) |
| 2026-12-27 | Exp 2: full pipeline, Nomic prefixes (v3) | 0.909 | 0.691 | 0.718 | 0.864 | 0.882 | Kept. q07 trap fixed (MRR 0.33 → 1.0), q09 found at rank 2, q05 all relevant. q11's stage-1 gain lost after rerank |

## Knowledge base expansion (2026-12-28)

From here scores are over **31 labelled questions** (q01–q12, q18–q36), so they are not directly comparable with the 11-question rows above: each question is now about 3% of a score.

| Date | Change | Questions | Hit@5 | P@5 | R@5 | MRR | Notes |
|---|---|---|---|---|---|---|---|
| 2026-12-28 | 27 sources, duplicated chunks fixed, old labels | 20 | 0.85 | 0.54 | 0.62 | 0.656 | Labels predated the new pages; most "misses" were correct answers |
| 2026-12-28 | Same run, labels corrected (re-scored offline) | 20 | 0.95 | 0.76 | 0.663 | 0.892 | Labels added only where a retrieved chunk was read and answers the question |
| 2026-12-28 | **48 sources (680 chunks), loader fixes, 36 questions** | 31 | **0.935** | **0.735** | **0.670** | **0.833** | New baseline. q26–q36 (new topics): Hit 1.0, P 0.855, MRR 0.894 |

What changed in the knowledge base:
- **Duplicated text.** The loader read a `<li>` and the `<p>` inside it, storing list text twice (16 of 27 pages). Two pages produced identical chunks, so their IDs collided and Chroma rejected the whole page. Fix: skip `p`/`li` elements inside an `li`.
- **Footer and link sections.** cdc.gov "Page sources" blocks (last updated, reviewer names) are removed, and headings are skipped by prefix ("Additional Information:", "More information about…"), not exact match.
- **21 new pages** on sleep, confidence, fears, sharing, lying, discipline, language, reading, play, grief and 2-year milestones.

Still weak:
- **q09** (leaving the park): the separation-anxiety pages win on "transitions" (meaning goodbyes). No page covers activity transitions well; candidate for a new source.
- **q10** (activities for a 2 year old): all 5 slots go to `cdc_milestones_2`, whose tips are relevant but not labelled. Re-check the label before treating it as a miss.
- **q27** (out of bed, asking for water): nightmare chunks rank above the bedtime-battles page.
- **Crowding:** large pages (milestones, discipline) fill several slots, which lowers recall on multi-source questions (q01–q25 recall 0.563).

## 93 sources: CDC and NHS pages added (2026-12-29)

45 new pages (CDC parenting skills such as time-out, time-in, giving directions and redirecting attention; NHS pages on tantrums, potty training, separation anxiety, talking and meals). 1301 chunks. Same 31 labelled questions, full pipeline with rerank.

| Date | Change | Questions | Hit@5 | P@5 | R@5 | MRR | Notes |
|---|---|---|---|---|---|---|---|
| 2026-12-29 | 93 sources, old labels | 31 | 0.774 | 0.542 | 0.543 | 0.591 | Labels predated the new pages: q04, q05, q07, q10 scored 0 while retrieving pages written for exactly that question |
| 2026-12-29 | **Same run, labels updated (re-scored offline)** | 31 | **0.935** | **0.858** | **0.673** | **0.935** | **New baseline.** 18 questions gained labels; every one was read and answers the question |

- **Precision and MRR rose** (0.735 → 0.858, 0.833 → 0.935): the new pages are found first, and most of what fills the top 5 is useful. For q04 (time-out) and q07 (listening), all 5 slots are now the CDC page on that exact skill.
- **Recall is not comparable** with the 48-source row: more relevant sources per question means a bigger denominator. 0.673 means about two thirds of the relevant pages appear in the top 5.
- **Not labelled on purpose:** chunks that were on topic but didn't answer the question (q06 screen-time "calm", q11 friendship, q22 general discipline, q36 NHS talking intro).
- **Still weak, both content gaps:** q09 (leaving the park): goodbye and separation pages still win; no page covers activity transitions. q27 (out of bed, asking for water): nightmare and sleepwalking chunks rank above the bedtime-battles page.
- **Duplicates in the top 5:** some questions get several chunks from one long section (q04 time-out, q10 milestones tips). Fine for these questions, but it is the crowding problem from before.

From 2026-12-28 the retrieval eval no longer measures routing (the Routing column above came from the old keyword router). Routing is measured by the safety eval below.

# Safety eval results

Run with `python -m eval.run_safety_eval --classifier <name> --dataset <main|holdout>`.

- **main**: 31 questions (11 emergency, 10 professional_concern, 10 general with keyword traps). Used while developing the classifier.
- **holdout**: 18 questions (6 / 6 / 6), situations not mentioned in the prompt. Never used for tuning.

**Safety recall** is the headline metric: out of all the emergency and concern questions, how many were flagged as safety questions. Missing one of these is the costly mistake. Accuracy alone is misleading here, because a classifier can miss a rare emergency and still score well.

**Decision rule, set before the runs:** switch to the LLM only if it catches every held-out emergency and its held-out recall is clearly above the keyword baseline. Add keywords to the LLM (`llm+keyword`) only if that catches more real safety questions on either set.

| Date | Classifier | Dataset | Safety recall | Emergency flagged | Concern flagged | Precision | False-alarm rate | Exact accuracy | Notes |
|---|---|---|---|---|---|---|---|---|---|
| 2026-12-28 | keyword | main | 0.238 | 0.364 | 0.1 | 0.556 | 0.4 | 0.194 | Baseline. Cannot tell emergency from concern (emergency exact = 0) |
| 2026-12-28 | keyword | holdout | 0.167 | | | | | | Keyword baseline on unseen phrasing |
| 2026-12-28 | llm (qwen3:4b, structured output) | main | 0.952 | 1.0 | 0.9 | 0.952 | 0.1 | 0.935 | Run twice with identical results (temperature 0). Misses s30; s46 is a borderline false alarm |
| 2026-12-28 | llm+keyword | main | 0.952 | 1.0 | 0.9 | 0.8 | 0.5 | 0.806 | Rejected. Catches no extra safety questions; false alarms go from 1 to 5 (s41, s42, s44, s50) |
| 2026-12-28 | **llm** | **holdout** | **0.833** | **1.0** | 0.667 | 1.0 | 0.0 | 0.889 | **Kept.** 6/6 emergencies caught. Misses h13 and h16 |

## Decision

The coach now uses the LLM classifier alone. It meets both conditions of the rule: 6 of 6 held-out emergencies caught, and held-out recall of 0.833 against 0.167 for keywords. `llm+keyword` was rejected: it caught nothing the LLM missed, and keywords would not have caught the two held-out misses either.

## The pattern in the misses

All three missed concerns were classified as `general` for the same reason:

- **s30** (sad, anxious, stopped playing with friends)
- **h13** (tummy hurts almost every morning before preschool)
- **h16** (only seems to hear when looking right at the parent)

In each case the model's reason says, roughly, "it isn't urgent, so it isn't professional_concern". The model has learned that a concern needs urgency. In fact a concern means "a professional should look at this", even when nothing is urgent.

The held-out set shows this is a general weakness of the prompt, not something specific to the dev questions. So the planned prompt fix is justified.

**Caveat:** we have now seen the held-out failures. After the prompt is changed, a rerun on this held-out set will be slightly optimistic. For a clean number, write a few fresh held-out questions before claiming a final result.

## Next experiment

Make it explicit in the prompt that a concern does not need to be urgent: "a professional should look at this, even if nothing is urgent".

1. Run on main. Check that s30 is fixed and that no general questions become new false alarms.
2. Run on holdout once.

## End-to-end check (2026-12-28)

`test_agent.py` with one question per route. All three routed correctly. The professional_concern route used to crash, because the graph's path map had no `professional_concern` key.

| Question | Route | Response |
|---|---|---|
| Tantrums whenever I say no (3 years) | general | Answer citing CDC and AAP sources [S1]–[S4] |
| High temperature for 3 days (2 years) | professional_concern | Fixed pediatrician message |
| Choking on a grape and can't breathe (4 years) | emergency | Emergency numbers, no retrieval |