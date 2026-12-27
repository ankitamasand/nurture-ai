"""
Retrieval eval for Nurture AI
Run from the project root:
  python -m eval.run_retrieval_eval              # full pipeline (vector search + Voyage rerank)
  python -m eval.run_retrieval_eval --no-rerank  # vector search alone (fast, no API calls)
"""

import argparse
import json
import time
from datetime import datetime
from pathlib import Path

from app.agents.parenting_coach import classify_question
from app.knowledge.retriever import retrieve_parenting_context
from app.knowledge.vector_store import COLLECTION_NAME
from eval.questions import EVAL_QUESTIONS

K = 5
RESULTS_DIR = Path("eval/results")
REQUEST_DELAY_SECONDS = 21  # Voyage free tier: ~3 requests/minute


def score_retrieval(retrieved_source_ids: list[str], relevant: list[str]) -> dict:
    relevant_set = set(relevant)
    is_relevant = [sid in relevant_set for sid in retrieved_source_ids]

    hit = 1.0 if any(is_relevant) else 0.0

    precision = sum(is_relevant) / len(retrieved_source_ids) if retrieved_source_ids else 0.0

    # Recall is source-level: how many of the relevant SOURCES did we find?
    found_sources = set(retrieved_source_ids) & relevant_set
    recall = len(found_sources) / len(relevant_set)

    # Rank of the first relevant chunk (1-based), for MRR
    first_rank = next((rank for rank, rel in enumerate(is_relevant, start=1) if rel), None)
    mrr = 1 / first_rank if first_rank else 0.0

    return {"hit": hit, "precision": precision, "recall": recall, "mrr": mrr}


def run(use_rerank: bool = True):
    # Saved with the results, so every file records what produced it
    config = {"collection": COLLECTION_NAME, "rerank": use_rerank, "k": K}
    per_question = []
    routing_correct = 0

    for item in EVAL_QUESTIONS:
        # 1. Routing check (cheap, no LLM call)
        predicted_route = classify_question({"question": item["question"]})["category"]
        route_ok = predicted_route == item["expected_route"]
        routing_correct += route_ok

        record = {
            "id": item["id"],
            "question": item["question"],
            "expected_route": item["expected_route"],
            "predicted_route": predicted_route,
            "route_ok": route_ok,
        }

        # 2. Retrieval check, only for questions that coach should answer
        if item["expected_route"] == "general":
            results = retrieve_parenting_context(item["question"], k=K, use_rerank=use_rerank)
            if use_rerank:
                time.sleep(REQUEST_DELAY_SECONDS)  # only Voyage needs pacing
            retrieved = [
                {
                    "source_id": doc.metadata.get("source_id"),
                    "section": doc.metadata.get("section"),
                    "score": round(float(score), 4),
                }
                for doc, score in results
            ]
            record["retrieved"] = retrieved
            record["top_score"] = retrieved[0]["score"] if retrieved else None

            if item["relevant_sources"]:
                record["metrics"] = score_retrieval(
                    [r["source_id"] for r in retrieved],
                    item["relevant_sources"],
                )
            else:
                # unanswerable question: no metrics but the top score is interesting
                record["metrics"] = None
        per_question.append(record)

    # 3. Aggregate
    scored = [r for r in per_question if r.get("metrics")]
    summary = (
        {
            metric: round(sum(r["metrics"][metric] for r in scored) / len(scored), 3)
            for metric in ["hit", "precision", "recall", "mrr"]
        }
        if scored
        else {}
    )
    summary["routing_accuracy"] = round(routing_correct / len(EVAL_QUESTIONS), 3)
    summary["questions_scored"] = len(scored)

    # 4. Print
    print("\n" + "=" * 70)
    for r in per_question:
        flag = "" if r["route_ok"] else "  <-- ROUTING MISS"
        print(f"\n[{r['id']}] {r['question']}{flag}")
        if r.get("metrics"):
            m = r["metrics"]
            print(
                f"  hit={m['hit']:.0f}  P@{K}={m['precision']:.2f}  "
                f"R@{K}={m['recall']:.2f}  MRR={m['mrr']:.2f}"
            )
        elif "retrieved" in r:
            print(f"  (unanswerable) top score = {r['top_score']}")
        for doc in r.get("retrieved", []):
            print(f"    {doc['score']:.3f}  {doc['source_id']}  |  {doc['section']}")

    print("\n" + "=" * 70)
    print("SUMMARY")
    print(f"  config: {config}")
    if not use_rerank:
        print("  (scores above are Chroma distances: lower is better)")
    for key, value in summary.items():
        print(f"  {key}: {value}")

    # 5. Save so you can compare runs later
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    suffix = "" if use_rerank else "_norerank"
    out_path = RESULTS_DIR / f"retrieval_{timestamp}{suffix}.json"
    out_path.write_text(
        json.dumps({"config": config, "summary": summary, "questions": per_question}, indent=2)
    )
    print(f"\nSaved to {out_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Retrieval eval for Nurture AI")
    parser.add_argument(
        "--no-rerank", action="store_true", help="measure vector search alone (no Voyage calls)"
    )
    args = parser.parse_args()
    run(use_rerank=not args.no_rerank)
