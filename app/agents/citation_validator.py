import re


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
