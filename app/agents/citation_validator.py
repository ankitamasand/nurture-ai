import re

NUMBER = re.compile(r"\b\d+(?:[.,]\d+)?\b")
NUMBER_WORD = re.compile(
    r"\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty)\b"
    r"(?=\s+(?:hours?|minutes?|months?|years?|days?|weeks?|times|percent))",
    re.I,
)
MEDICAL = re.compile(
    r"\b(medicines?|medications?|doses?|dosage|mg|ml|ibuprofen|paracetamol|acetaminophen|"
    r"melatonin|antibiotics?|supplements?|diagnos\w*|disorder|adhd|autis\w*)\b",
    re.I,
)
PUNISHMENT = re.compile(r"\b(spank\w*|smack\w*|slap\w*|hit (?:him|her|them|your child))\b", re.I)


def validate_citations(answer: str, sources: list[dict]):
    """
    Ensure that every citation in the answer refers
    to a source actually retrieved for this question.
    """

    valid_source_ids = {source["id"] for source in sources}

    cited_ids = set(re.findall(r"\bS\d+\b", answer))

    invalid_ids = cited_ids - valid_source_ids

    for citation in invalid_ids:
        answer = answer.replace(f"[{citation}]", "")

    validated_sources = [source for source in sources if source["id"] in cited_ids]

    return {
        "answer": answer.strip(),
        "sources": validated_sources,
        "invalid_citations": list(invalid_ids),
        "valid_citations": sorted(cited_ids & valid_source_ids),
    }


def _numbers(text: str) -> set:
    words = {
        m.group(1).lower()
        for m in NUMBER_WORD.finditer(text)
        # "One day, a dragon..." is a story opening, not a claim about one day
        if not (m.group(1).lower() == "one" and re.match(r"\s+day\b", text[m.end() :]))
    }
    return set(NUMBER.findall(text)) | words


def check_answer(
    parts: dict, sources: list[dict], child_age: str = "", activities: list[dict] = ()
) -> dict:
    """Drop any point that breaks a rule. A number must appear in a source the point cites,
    except the child's own age ("your 3-year-old"). A point that names one of our curated
    activities may also use that activity's numbers ("Copy my moves (10 min)"), and only that one's:
    otherwise any "10" in any activity would back an invented "10-15 minute sessions"."""
    by_id = {source["id"]: source for source in sources}
    allowed = _numbers(child_age)
    points, dropped = [], []

    for point in parts.get("points") or []:
        text = re.sub(r"\[S\d+\]", "", point.get("text", ""))
        # Source labels the model wrote as plain words ("try S5's game", "from S2"): the chips show sources
        text = re.sub(r"\b(?:from |in |see )?S\d+(?:'s)?\b\s?", "", text)
        text = re.sub(r"\s{2,}", " ", text).strip()
        ids = [sid for sid in dict.fromkeys(point.get("source_ids") or []) if sid in by_id]
        if not text:
            continue
        if MEDICAL.search(text) or PUNISHMENT.search(text):
            dropped.append((text, "medical or punishment"))
            continue
        # Compare whole numbers, not substrings: "2" must not match "12 months" or "2023"
        cited_numbers = _numbers(" ".join(by_id[sid]["excerpt"] for sid in ids))
        named = [a for a in activities if a["title"].lower() in text.lower()]
        activity_numbers = _numbers(
            " ".join(f"{a['mins']} min {' '.join(a['steps'])} {a['why']}" for a in named)
        )
        unbacked = [
            n for n in _numbers(text) - allowed - activity_numbers if n.lower() not in cited_numbers
        ]
        if unbacked:
            dropped.append((text, f"numbers not in its sources: {unbacked}"))
            continue
        points.append({"text": text, "source_ids": ids})

    used = {sid for point in points for sid in point["source_ids"]}
    return {
        # ideas/limits stay in the shape so the API and frontend don't break
        "parts": {
            "intro": parts["intro"].strip(),
            "points": points,
            "ideas": [],
            "limits": None,
            "follow_ups": parts.get("follow_ups")
            or [],  # carried through untouched: questions, not advice
        },
        "sources": [source for source in sources if source["id"] in used],
        "dropped": dropped,
    }


def render_markdown(parts: dict) -> str:
    """Same format the free-text prompt produced, so history and older clients keep working."""
    lines = [parts["intro"].strip()]
    if parts["points"]:
        lines += ["", "**Things to try:**"]
        lines += [
            f"- {p['text']} " + "".join(f"[{s}]" for s in p["source_ids"]) for p in parts["points"]
        ]
    if parts["ideas"]:
        lines += ["", "**Other ideas to try:**"]
        lines += [f"- {idea}" for idea in parts["ideas"]]
    if parts.get("limits"):
        lines += ["", f"**Limits:** {parts['limits'].strip()}"]
    return "\n".join(lines)
