# Learning notes

Notes collected while building Nurture AI.

## Retrieval metrics

- **Recall@5**: did we retrieve the relevant knowledge?
- **Precision@5**: how many of the retrieved chunks were relevant?
- **Hit@5**: did at least one relevant chunk come back?
- **MRR**: how high does the first relevant chunk rank? (1 / rank)

## Ideas to explore

- Query preprocessing and rewriting
- Metadata-aware retrieval using topic and age group

## Four approaches to reranking

### 1. Keyword-based reranking

Checks for overlapping words between the question and each document.

- Fast
- Cheap
- No additional model required
- Doesn't understand synonyms or deeper meaning

### 2. Cross-encoder reranking

A **bi-encoder** (used for vector search) encodes the query and each document independently:

```
query    -> encoder -> query vector    \
                                        cosine similarity
document -> encoder -> document vector /
```

A **cross-encoder** sees both inputs at the same time, so it can judge relevance much more precisely, but it's too slow to run over a whole database:

```
[query + document] -> encoder -> relevance score
```

### 3. LLM-based reranking

Instead of a specialised reranker, ask an LLM: "Given this question and these five documents, rank them by relevance."

### 4. Hybrid retrieval + reranking

```
user question
    |
hybrid retrieval (vector search + BM25 keyword search)
    |
retrieve 15-20 chunks
    |
cross-encoder reranking (score every question-document pair)
    |
select top 3-5 relevant chunks
    |
LLM generates a grounded answer
```

**Decision:** we first planned to use a local cross-encoder (`BAAI/bge-reranker-base`), then switched to the hosted **Voyage `rerank-2.5`** reranker. The current pipeline is vector search (20 candidates) → Voyage rerank → top 5.

## Lessons so far

- **Check the content before tuning retrieval.** Early tantrum questions got poor results because the knowledge base held an "about" page with no actual advice. No reranker can surface content that isn't there.
- **A valid citation is not a grounded claim.** The citation validator checks that a source ID exists, not that the source supports the sentence. Small models often merge a supported claim with an invented one under the same citation.
- **A clear output format makes answers easier to check.** Separating "What the sources suggest" from "Other ideas to try" makes it much easier to check which claims need a source.
- **Change one thing at a time.** If the content and the prompt change together, you can't tell which one helped.
- **Web scraping rules have exceptions.** Removing `<form>` elements deleted the entire AAP page, because ASP.NET sites wrap the whole page in one form.
