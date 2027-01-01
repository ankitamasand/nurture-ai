"""
Step 2: classify each Open Library candidate with the LLM.

"""

import json
import re

from pathlib import Path
from typing import Literal
from pydantic import BaseModel, Field

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_ollama import ChatOllama

from app.books.types import Theme, Topic

ROOT = Path(__file__).resolve().parents[2]
IN = ROOT / "data" / "book_candidates.json"
OUT = ROOT / "data" / "book_classified.json"


class BookClassification(BaseModel):
    themes: list[Theme] = Field(max_length=3, description="1-3 themes, most important first")
    age_min: int = Field(ge=1, le=12, description="Youngest age the book suits")
    age_max: int = Field(ge=1, le=12, description="Oldest age the book suits")
    topics: list[Topic] = Field(
        max_length=2, description="Parenting topics the book is really about. Usually empty"
    )
    is_story_book: bool = Field(
        description="False for songbooks, play scripts, sticker, activity or board-book spin-offs"
    )
    why: str = Field(
        max_length=200,
        description="One sentence for a parent: what happens in the story and why read it",
    )


PROMPT = """You classify children's books for parents of 2 to 6 year old.
You get facts from a library catalogue. Use only those facts.
- themes: what the book is mostly about.
- ages: judge from the subjects. "Picture books", "Kindergarten" suit about 2-6;
chapter books and novels suit 7 or older.
- topics: only if the story is really about that subject (a bedtime story -> sleep, 
a story about big feelings -> feelings). Most books have no topic: leave it empty.
- why: describe the story only. Ignore sales, awards, films and stage versions.
If there is no description, keep it general and do not invent a plot.
"""

classify_llm = ChatOllama(
    model="qwen3:4b", temperature=0, reasoning=False, num_predict=400
).with_structured_output(BookClassification)


def clean_subjects(subjects: list[str]) -> list[str]:
    # Drop catalogue tags in other languages ("Cuentos-", "Libros infantiles")
    return [s for s in subjects if not s.endswith("-") and re.fullmatch(r"[A-Za-z ,'’:()&-]+", s)]


def classify(candidate: dict) -> dict:
    description = (candidate.get("description") or "").strip()[:1200] or None
    facts = (
        f"Title: {candidate['title']}\n"
        f"Authors: {', '.join(candidate['authors'])}\n"
        f"First published: {candidate['year']}\n"
        f"Subjects: {', '.join(clean_subjects(candidate['subjects'])) or 'none'}\n"
        f"Description: {description or 'none'}"
    )
    result = classify_llm.invoke([SystemMessage(content=PROMPT), HumanMessage(content=facts)])
    data = result.model_dump()
    data["ages"] = [data.pop("age_min"), data.pop("age_max")]
    # remove duplicates from themes
    data["themes"] = list(dict.fromkeys(data["themes"]))
    # Add the judgments to the facts: the model has no way to change title, author or cover
    return {**candidate, **data, "description": description}


def main():
    candidates = json.loads(IN.read_text())["candidates"]
    done = {c["olid"]: c for c in json.loads(OUT.read_text())} if OUT.exists() else {}
    for i, candidate in enumerate(candidates, 1):
        if candidate["olid"] in done:
            continue  # already classified: a re-run only does the new ones
        try:
            done[candidate["olid"]] = classify(candidate)
            print(
                f"[{i}/{len(candidates)}] {candidate['title']}: {done[candidate['olid']]['ages']} {done[candidate['olid']]['themes']}"
            )
        except Exception as error:
            print(f"[{i}/{len(candidates)}] FAILED {candidate['title']}: {error}")
        OUT.write_text(
            json.dumps(list(done.values()), indent=2, ensure_ascii=False)
        )  # save after every book


if __name__ == "__main__":
    main()
