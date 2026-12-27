import hashlib
import re


def split_into_chunks(
    document: dict,
    chunk_size: int = 700,
    overlap: int = 100,
) -> list[dict]:

    results = []

    # Process each webpage section independently.
    for section in document["sections"]:
        heading = section["heading"]
        paragraphs = [p.strip() for p in section["content"].split("\n\n") if p.strip()]

        current_sentences = []
        current_length = 0
        section_chunks = []

        for paragraph in paragraphs:
            sentences = re.split(r"(?<=[.!?])\s+", paragraph)

            for sentence in sentences:
                sentence = sentence.strip()

                if not sentence:
                    continue

                if current_sentences and current_length + len(sentence) > chunk_size:
                    section_chunks.append(" ".join(current_sentences))

                    overlap_sentences = []
                    overlap_length = 0

                    for previous in reversed(current_sentences):
                        if overlap_length + len(previous) > overlap:
                            break

                        overlap_sentences.insert(0, previous)
                        overlap_length += len(previous)

                    current_sentences = overlap_sentences
                    current_length = sum(len(s) for s in current_sentences)

                current_sentences.append(sentence)
                current_length += len(sentence)

        if current_sentences:
            section_chunks.append(" ".join(current_sentences))

        for chunk in section_chunks:
            normalized = " ".join(chunk.split())

            stable_input = f"{document['source_id']}:{heading}:{normalized}"

            chunk_id = hashlib.sha256(stable_input.encode("utf-8")).hexdigest()
            # Contextual chunk header: give the embedding model the context the chunk lost
            if heading == document["title"]:
                header = document["title"]
            else:
                header = f"{document['title']} > {heading}"

            results.append(
                {
                    "id": chunk_id,
                    "source_id": document["source_id"],
                    "title": document["title"],
                    "publisher": document["publisher"],
                    "url": document["url"],
                    "topics": document["topics"],
                    "age_group": document["age_group"],
                    "section": heading,
                    "chunk_index": len(results),
                    "content": f"{header}\n\n{normalized}",
                    "review_status": "source_identified",
                }
            )

    return results
