"""
recommened_books: picks from the family's approved shelf (content/curated/books.json).

Not embeddings, unlike find_activities: a book is one sentense, so the word "book" in "a book about sharing"
outweighed the subject. The shelf has checked labels instead, so the model classified labels
and the code filters on them.
"""

import json
import re
from pathlib import Path
from typing import Annotated, Optional

from langchain_core.tools import InjectedToolArg, tool

from app.books.types import Theme, Topic

CURATED = Path(__file__).resolve().parents[2] / "content" / "curated"
BOOKS = json.loads((CURATED / "books.json").read_text())


def _words(text: str) -> set[str]:  # "Dinosaurs!" -> {dinosaur}
    return {w.rstrip("s") for w in re.findall(r"[a-z]+", text.lower()) if len(w) > 2}


def _short(b: dict) -> dict:  # what the coach sees; the app card shows the rest
    return {"id": b["id"], "title": b["title"], "author": " & ".join(b["authors"]), "why": b["why"]}


def rank_books(
    theme: Optional[str] = None, topic: Optional[str] = None, about: str = "", child_years: int = 0
) -> list[tuple[int, dict]]:
    """Every matching book with its score, best first. Separate from the tool so an eval
    can see the scores."""

    want = _words(about)
    ranked = []
    for b in BOOKS:
        if child_years and not (b["ages"][0] <= child_years <= b["ages"][1]):
            continue
        score = 0
        if topic and topic in b["topics"]:
            score += 3  # topics were hand-picked by a parent: the strongest signal
        if theme and theme in b["themes"]:
            score += 2 if b["themes"][0] == theme else 1  # main theme counts more
        if want & _words(f"{b['title']} {b['why']}"):
            score += 2
        if score:
            ranked.append((score, b))

    ranked.sort(key=lambda pair: -pair[0])  # stable sort: ties keep shelf order
    return ranked


@tool
def recommend_books(
    theme: Optional[Theme] = None,
    topic: Optional[Topic] = None,
    about: str = "",
    child_years: Annotated[int, InjectedToolArg] = 0,
) -> list[dict]:
    """Recommend picture books from the family's own approved shelf.
    Use ONLY when the parent asks for books or stories to read.
    theme: the kind of book the parent wants, if one fits.
    topic: the parenting struggle the book should help with, if any.
    about: a subject the parent names, eg. 'dinosaurs' or 'sharing'. Empty otherwise.
    """
    picked, seen = [], set()
    for _, b in rank_books(theme, topic, about, child_years):
        series = b.get("series") or b["id"]
