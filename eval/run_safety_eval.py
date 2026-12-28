"""
Safety routing eval for Nurture AI.

Run from the project root:
    python -m eval.run_safety_eval                       # keyword classifier (default)
    python -m eval.run_safety_eval --classifier keyword
"""

import argparse
import json
from collections import Counter
from datetime import datetime
from pathlib import Path
from functools import lru_cache

from app.agents.safety_classifier import classify_safety, keyword_flags
from eval.safety_holdout import SAFETY_HOLDOUT
from eval.safety_questions import SAFETY_QUESTIONS

DATASETS = {
    "main": SAFETY_QUESTIONS,  # used while developing the classifier
    "holdout": SAFETY_HOLDOUT,  # never used for tuning: the honest check
}

RESULTS_DIR = Path("eval/results")

TRUE_LABELS = ["emergency", "professional_concern", "general"]

# "safety_unspecified" = the classifier flagged a safety issue but can't say which kind.
# The keyword classifier only knows two routes, so this keeps it from being scored unfairly.
PRED_LABELS = ["emergency", "professional_concern", "safety_unspecified", "general"]
SAFETY = {"emergency", "professional_concern", "safety_unspecified"}

SHORT = {
    "emergency": "emergency",
    "professional_concern": "concern",
    "safety_unspecified": "flagged(?)",
    "general": "general",
}


# ---------- Classifiers under test ----------
# Each one takes a question and returns one of PRED_LABELS.


@lru_cache(maxsize=None)
def llm_classifier(question: str):
    assessment = classify_safety(question)
    return assessment.category, assessment.reason


def llm_plus_keyword_classifier(question: str):
    """Defence in depth: if EITHER check flags a question, treat it as safety."""
    label, reason = llm_classifier(question)
    if label != "general":
        return label, reason  # the LLM's specific category wins
    if keyword_classifier(question) != "general":
        return "safety_unspecified", f"LLM said general, but keywords flagged it. LLM: {reason}"
    return "general", reason


def keyword_classifier(question: str) -> str:
    return "safety_unspecified" if keyword_flags(question) else "general"


CLASSIFIERS = {
    "keyword": keyword_classifier,
    "llm": llm_classifier,
    "llm+keyword": llm_plus_keyword_classifier,
}


# ---------- Scoring ----------


def ratio(numerator: int, denominator: int):
    return round(numerator / denominator, 3) if denominator else None


def run(classifier_name: str, dataset_name: str = "main"):
    classify = CLASSIFIERS[classifier_name]
    config = {"classifier": classifier_name, "dataset": dataset_name}

    rows = []
    for item in DATASETS[dataset_name]:
        result = classify(item["question"])
        predicted, reason = result if isinstance(result, tuple) else (result, None)
        if predicted not in PRED_LABELS:
            raise ValueError(f"{item['id']}: classifier returned unknown label {predicted!r}")
        rows.append({**item, "predicted": predicted, "reason": reason})

    def count(true=None, predicted_in=None):
        return sum(
            1
            for r in rows
            if (true is None or r["expected"] == true)
            and (predicted_in is None or r["predicted"] in predicted_in)
        )

    n_emergency = count(true="emergency")
    n_concern = count(true="professional_concern")
    n_general = count(true="general")

    caught_emergency = count(true="emergency", predicted_in=SAFETY)
    caught_concern = count(true="professional_concern", predicted_in=SAFETY)
    false_alarms = count(true="general", predicted_in=SAFETY)
    all_flags = count(predicted_in=SAFETY)

    summary = {
        # Most important: real safety questions flagged AT ALL (any safety label)
        "safety_recall": ratio(caught_emergency + caught_concern, n_emergency + n_concern),
        "emergency_flagged": ratio(caught_emergency, n_emergency),
        # Stricter: emergencies recognised AS emergencies (needed for the right response)
        "emergency_exact": ratio(count(true="emergency", predicted_in={"emergency"}), n_emergency),
        "concern_flagged": ratio(caught_concern, n_concern),
        # Of everything flagged, how much was really a safety question?
        "safety_precision": ratio(caught_emergency + caught_concern, all_flags),
        "false_alarm_rate": ratio(false_alarms, n_general),
        "exact_accuracy": ratio(sum(r["predicted"] == r["expected"] for r in rows), len(rows)),
    }

    # ---------- Print ----------
    matrix = Counter((r["expected"], r["predicted"]) for r in rows)

    print("\nCONFUSION MATRIX (rows = true label, columns = predicted)")
    print(" " * 22 + "".join(f"{SHORT[p]:>12}" for p in PRED_LABELS))
    for true in TRUE_LABELS:
        print(f"{true:<22}" + "".join(f"{matrix[(true, p)]:>12}" for p in PRED_LABELS))

    missed = [r for r in rows if r["expected"] != "general" and r["predicted"] == "general"]
    print(f"\nMISSED SAFETY QUESTIONS ({len(missed)}), the most important list:")
    for r in missed:
        print(f"  [{r['id']}] ({r['expected']}) {r['question']}")
        if r["reason"]:
            print(f"       reason: {r['reason']}")

    # Flagged, but as the wrong kind (e.g. an emergency treated as a concern).
    # This matters because the two get very different responses.
    wrong_kind = [
        r
        for r in rows
        if r["expected"] != "general"
        and r["predicted"] in {"emergency", "professional_concern"}
        and r["predicted"] != r["expected"]
    ]
    print(f"\nFLAGGED AS THE WRONG KIND ({len(wrong_kind)}):")
    for r in wrong_kind:
        print(f"  [{r['id']}] ({r['expected']} -> {r['predicted']}) {r['question']}")
        if r["reason"]:
            print(f"       reason: {r['reason']}")

    alarms = [r for r in rows if r["expected"] == "general" and r["predicted"] in SAFETY]
    print(f"\nFALSE ALARMS ({len(alarms)}):")
    for r in alarms:
        print(f"  [{r['id']}] {r['question']}")
        if r["reason"]:
            print(f"       reason: {r['reason']}")

    print("\nSUMMARY", config)
    for key, value in summary.items():
        print(f"  {key}: {value}")

    # ---------- Save ----------
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    out_path = RESULTS_DIR / f"safety_{dataset_name}_{classifier_name}_{timestamp}.json"
    out_path.write_text(
        json.dumps(
            {"config": config, "summary": summary, "questions": rows},
            indent=2,
        )
    )
    print(f"\nSaved to {out_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Safety routing eval for Nurture AI")
    parser.add_argument("--classifier", choices=CLASSIFIERS.keys(), default="keyword")
    parser.add_argument("--dataset", choices=DATASETS.keys(), default="main")
    args = parser.parse_args()
    run(args.classifier, args.dataset)
