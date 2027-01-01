import json
from pathlib import Path

import numpy as np
from app.knowledge.vector_store import (
    embeddings,
)  # same Nomic model and prefixes as the knowledge base

from langchain_core.tools import tool

# The same JSON file the web app imports, so the coach and the app always show the same activities
CURATED = Path(__file__).resolve().parents[2] / "content" / "curated"
ACTIVITIES = json.loads((CURATED / "activities.json").read_text())


def _doc(a):  # what gets embedded: everything that describes the activity
    return (
        f"{a['title']}. {a['why']} Topics: {' '.join(a['topics'])}. Steps: {' '.join(a['steps'])}"
    )


# Only 29 activities: embed once when the module loads and keep the vectors in memory
_VECTORS = np.array(embeddings.embed_documents([_doc(a) for a in ACTIVITIES]))
_VECTORS /= np.linalg.norm(_VECTORS, axis=1, keepdims=True)

MIN_SIMILARITY = 0.55  # tune with an eval: below this, nothing fits, so return nothing


def _short(a):  # what the coach sees: enough to introduce it; the app card has the full steps
    return {
        "id": a["id"],
        "title": a["title"],
        "mins": a["mins"],
        "need": a["need"],
        "why": a["why"].replace("{n}", "your child"),
    }


def rank_activities(request: str) -> list[tuple[float, dict]]:
    """Every activity with its similarity to the request, best first.
    Kept outside the tool so the eval can see all the scores, including those below the cutoff."""
    q = np.array(embeddings.embed_query(request))
    scores = _VECTORS @ (q / np.linalg.norm(q))  # cosine similarity with every activity
    return sorted(zip(scores.tolist(), ACTIVITIES), key=lambda pair: -pair[0])


@tool
def find_activities(request: str, max_results: int = 3) -> list[dict]:
    """Find parent-and-child activities from Nurture's hand-written list.
    Use ONLY when the parent asks for activities, games, play ideas or things to do together.
    request: what the parent wants, in their words, eg. 'calm game before bed' or 'help with sharing'
    """
    ranked = rank_activities(request)
    return [_short(a) for score, a in ranked[:max_results] if score >= MIN_SIMILARITY]
