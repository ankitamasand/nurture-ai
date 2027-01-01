"""Look up the seed books in Open Library and save candidates for review.
Run: PYTHONPATH=. venv/bin/python -m app.books.lookup
Nothing here is approved: candidates go to data/book_candidates.json (gitignored)."""

import json
import re
import time
from pathlib import Path
from typing import Optional

import httpx

ROOT = Path(__file__).resolve().parents[2]
SEEDS = ROOT / "content" / "curated" / "book_seeds.json"
OUT = ROOT / "data" / "book_candidates.json"

API = "https://openlibrary.org/search.json"
FIELDS = "key,title,author_name,first_publish_year,cover_i,isbn,edition_count,subject,description,number_of_pages_median"
# Open Library asks API users to identify themselves; a generic name, no personal details
HEADERS = {"User-Agent": "NurtureBooks/0.1 (learning project)"}

# Spin-offs around a book: not the story itself
NOISE = re.compile(
    r"\b(sticker|songs?|annual|colou?ring|activity|puzzle|jigsaw|calendar|box set|collection|"
    r"treasury|nature trail|audio|magnet|cards?|poster|diary|journal|"
    r"cookbook|make and do|cd|bookcase|biggie|volume \d+|\d+-copy|pack)\b",
    re.I,
)


def _norm(text: str) -> str:
    """Compare titles loosely, so editions of one book count as the same title."""
    text = re.sub(r"\(.*?\)", "", text.lower())  # series names in brackets: "(Elephant and Piggie)"
    text = re.sub(r"^the |, the$", "", text.strip())  # "The Fairytale…" / "…Little Mermaid, the"
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", "", text)).strip()


def search(**params) -> list[dict]:
    time.sleep(1)  # be polite: about one request per second
    params = {**params, "fields": FIELDS, "limit": params.get("limit", 20)}
    response = httpx.get(API, params=params, headers=HEADERS, timeout=30)
    response.raise_for_status()
    return response.json().get("docs", [])


def _candidate(doc: dict, seed: dict) -> dict:
    return {
        "title": doc["title"],
        "authors": doc.get("author_name", []),
        "year": doc.get("first_publish_year"),
        "olid": doc["key"],
        "cover_id": doc.get("cover_i"),
        "isbn": (doc.get("isbn") or [None])[0],
        "editions": doc.get("edition_count", 0),
        "subjects": (doc.get("subject") or [])[:10],
        "seed": seed["query"],
        "description": doc.get("description"),
        "pages": doc.get("number_of_pages_median"),
    }


def _keep(doc: dict, author: Optional[str]) -> bool:
    if NOISE.search(doc.get("title", "")):
        return False
    if author:  # the seed's author must be one of the book's authors
        surname = _norm(author).split()[-1]
        return any(surname in _norm(a) for a in doc.get("author_name", []))
    return True


def lookup(seed: dict) -> list[dict]:
    author = seed.get("author")
    if seed["kind"] == "title":
        if not author:
            return []  # too ambiguous to pick automatically: it goes to "missing" for a person to fix
        docs = [d for d in search(title=seed["query"], author=author or "") if _keep(d, author)]
        exact = [d for d in docs if _norm(d["title"]) == _norm(seed["query"])]
        # Most editions = the real book, not an obscure reprint
        best = max(exact or [], key=lambda d: d.get("edition_count", 0), default=None)
        return [_candidate(best, seed)] if best else []

    if seed["kind"] == "series":
        docs = search(q=seed["query"], author=author or "", limit=50)
        words = _norm(seed["query"]).split()
        # Check the full title: the series name is often only in brackets, which _norm removes
        docs = [d for d in docs if _keep(d, author) and any(w in d["title"].lower() for w in words)]
    else:  # author: rank their books, keep picture books
        docs = search(author=seed["query"], sort="editions", limit=100)
        docs = [
            d
            for d in docs
            if _keep(d, seed["query"])
            and any(
                "picture book" in s.lower() or "stories in rhyme" in s.lower()
                for s in d.get("subject") or []
            )
        ]

    # One entry per title: keep the one with the most editions
    by_title: dict[str, dict] = {}
    for d in docs:
        key = _norm(d["title"])
        if key not in by_title or d.get("edition_count", 0) > by_title[key].get("edition_count", 0):
            by_title[key] = d
    ranked = sorted(by_title.values(), key=lambda d: -d.get("edition_count", 0))
    return [_candidate(d, seed) for d in ranked[:30]]


def main():
    seeds = json.loads(SEEDS.read_text())
    found, missing = {}, []
    for seed in seeds:
        results = lookup(seed)
        print(f"{seed['query']!r}: {len(results)} found")
        if not results:
            missing.append(seed)
        for c in results:
            # The same book can come from two seeds (an author and a title), sometimes as two
            # Open Library records: keep one per title
            found.setdefault(_norm(c["title"]), c)
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(
        json.dumps(
            {"candidates": list(found.values()), "missing": missing}, indent=2, ensure_ascii=False
        )
    )
    print(f"\n{len(found)} candidates, {len(missing)} seeds not found -> {OUT}")


if __name__ == "__main__":
    main()
