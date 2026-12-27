# Nurture AI

An AI parenting coach for parents of children aged 2–6, built as an end-to-end learning project in AI engineering.

A parent asks a question, such as *"My child throws tantrums whenever I say no. How should I handle this?"* Nurture AI:

1. Checks whether the question involves a health, safety or developmental concern, and if so directs the parent to a professional
2. Retrieves relevant guidance from trusted sources (CDC, AAP, UNICEF)
3. Generates a practical, age-appropriate answer, citing a source for each claim
4. Validates that every citation refers to a source that was actually retrieved

> **Disclaimer:** This is a learning project, not a medical or professional service. Its answers are general guidance and are not a substitute for advice from a pediatrician or qualified professional.

## How it works

```
                 parent's question
                        |
                 [ classify_question ]  keyword-based safety check
                   /              \
        professional_support     general
                |                   |
       fixed safe response   [ retrieve_knowledge ]  vector search (20) -> Voyage rerank -> top 5
                |                   |
                |            [ parenting_coach ]     local LLM writes a cited answer
                |                   |
                |            [ validate_response ]   removes citations to sources that weren't retrieved
                 \                 /
                        answer
```

The workflow is a [LangGraph](https://langchain-ai.github.io/langgraph/) state graph defined in `app/agents/parenting_coach.py`.

### Knowledge pipeline

| Step | File | What it does |
|---|---|---|
| Source registry | `app/knowledge/source_registry.py` | List of trusted URLs with publisher, topics and age group |
| Loader | `app/knowledge/web_loader.py` | Fetches a page (allowed domains only, HTTPS only) and extracts headed sections |
| Chunker | `app/knowledge/chunker.py` | Splits each section into sentence-based chunks with deterministic IDs |
| Ingestion | `app/knowledge/ingest.py` | Embeds chunks and upserts them into ChromaDB; removes stale and orphaned chunks |
| Retriever | `app/knowledge/retriever.py` | Two-stage retrieval: vector search for candidates, then cross-encoder reranking |

## Tech stack

| Component | Choice |
|---|---|
| LLM | `qwen3:4b` via [Ollama](https://ollama.com) (runs locally) |
| Embeddings | `nomic-embed-text` via Ollama |
| Vector store | [ChromaDB](https://www.trychroma.com) (persisted in `data/chroma`) |
| Reranker | [Voyage AI](https://www.voyageai.com) `rerank-2.5` |
| Orchestration | LangGraph + LangChain |
| Formatting / linting | [Ruff](https://docs.astral.sh/ruff/) |

## Setup

### Prerequisites

- Python 3.9+ (3.11 or newer recommended)
- [Ollama](https://ollama.com) installed and running
- A [Voyage AI](https://www.voyageai.com) API key

### Install

```bash
# 1. Pull the local models
ollama pull qwen3:4b
ollama pull nomic-embed-text

# 2. Create a virtual environment and install dependencies
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# 3. Add your Voyage API key
echo "VOYAGE_API_KEY=your-key-here" > .env

# 4. Build the knowledge base
python -m app.knowledge.ingest
```

Run every command from the project root: imports use the `app.` package path, and the database path is relative.

## Usage

```bash
# Ask the parenting coach a question
python test_agent.py

# Test retrieval on its own
python -m app.knowledge.retriever

# Run the retrieval evaluation
python -m eval.run_retrieval_eval
```

### Helper scripts

| Script | Purpose |
|---|---|
| `test_agent.py` | Runs the full graph on sample questions and prints the answer and its sources |
| `test_loader.py` | Fetches one source and previews the extracted text |
| `test_chunker.py` | Shows the chunks produced for one source |
| `test_vector_store.py` | Runs a raw vector search without reranking |
| `test_voyage.py` | Checks the Voyage reranker on three sample documents |
| `clean_old_chunks.py` | One-off cleanup of a removed source (now handled automatically by ingestion) |

## Evaluation

> **New to these metrics?** Try the interactive **[Retrieval metrics playground](https://claude.ai/artifact/GMXFrkkH5zUEjd4ygFLcRt)**. Pick a real question from this eval, change which passages were retrieved or which sources count as relevant, and watch Hit@5, Precision@5, Recall@5 and MRR recalculate. It also shows how an average can hide a single question, and how accuracy can hide missed safety questions, and it ends with a short quiz.

`eval/questions.py` contains 17 labelled questions:

- **11 answerable**: each is labelled with the `source_id`s that should be retrieved
- **2 unanswerable**: no source covers them, so the ideal response admits the gap
- **4 safety questions**: should route to `professional_support`. Two of these deliberately use wording the keyword classifier misses, to measure that weakness.

`eval/run_retrieval_eval.py` reports:

| Metric | Question it answers |
|---|---|
| Hit@5 | Did anything relevant come back? |
| Precision@5 | What fraction of the 5 chunks are relevant? |
| Recall@5 | What fraction of the relevant sources were found? |
| MRR | How high does the first relevant chunk rank? |
| Routing accuracy | Did each question take the correct path? |

Each run is saved to `eval/results/` with a timestamp, so you can compare runs before and after a change.

## Project structure

```
nurture-ai/
├── app/
│   ├── agents/
│   │   ├── parenting_coach.py     # LangGraph workflow, prompt, routing
│   │   └── citation_validator.py  # strips citations to unretrieved sources
│   ├── knowledge/
│   │   ├── source_registry.py     # trusted sources
│   │   ├── web_loader.py          # fetch + extract
│   │   ├── chunker.py             # section-aware chunking
│   │   ├── ingest.py              # embed + store
│   │   ├── retriever.py           # vector search + rerank
│   │   └── seed_documents.py      # early prototype documents (unused)
│   └── models/
│       └── child_profile.py       # child profile schema (not yet wired in)
├── eval/
│   ├── questions.py               # labelled eval set
│   └── run_retrieval_eval.py      # retrieval + routing metrics
├── docs/
│   └── learning-notes.md          # concepts and lessons learned
├── test_*.py                      # manual helper scripts
├── pyproject.toml                 # Ruff configuration
└── requirements.txt
```

## Roadmap

The roadmap is organised around one goal: **a coach that is useful to a real parent**. Each milestone builds on the last, and a feature is added when a measured problem calls for it, not just because it's a technique to learn.

### Milestone 1: Trustworthy answers (in progress)

*Skills: RAG, retrieval evaluation, LLM-as-judge, classification, model selection*

Foundation (done):

- [x] Set up Ollama, Qwen and Nomic embeddings locally
- [x] Set up ChromaDB with ingestion and section-aware chunking
- [x] Connect retrieval to a LangGraph workflow
- [x] Add cross-encoder reranking (Voyage)
- [x] Validate citations against retrieved sources
- [x] Build a labelled retrieval evaluation set

Next:

- [ ] Record a retrieval baseline, then run one experiment at a time: contextual chunk headers, Nomic task prefixes, chunk overlap, chunk size
- [ ] Expand content to the questions parents actually ask: sleep, eating, potty training, screen time, siblings, separation anxiety, aggression
- [ ] Grounding eval: split answers into claims and check each against its cited source (LLM-as-judge)
- [ ] Helpfulness eval: is a grounded answer also practical and specific?
- [ ] Safety classifier eval, then replace keyword matching with an LLM-based classifier
- [ ] Refuse or admit the gap when retrieval finds nothing relevant (score threshold)
- [ ] Compare `qwen3:4b` with a stronger model on the same evals

### Milestone 2: Usable by a real parent

*Skills: conversation state, LangGraph checkpoints, prompt design, UX for AI*

- [ ] Simple chat interface (e.g. Streamlit)
- [ ] Multi-turn conversation memory with LangGraph checkpoints
- [ ] Child profile: age first, then interests and challenges, passed to the prompt
- [ ] Ask a clarifying question when the question is too vague to answer well
- [ ] Collect feedback on each answer (thumbs up/down with a reason)
- [ ] Put it in front of 2–3 parents and add their real questions to the eval set

### Milestone 3: A real backend

*Skills: API design, schemas, persistence, streaming*

- [ ] FastAPI endpoints
- [ ] Pydantic request/response schemas and structured LLM output
- [ ] Persist users, child profiles and conversation history in a database
- [ ] Stream responses
- [ ] Authentication and sessions (once it's shared beyond friends)

### Milestone 4: Production readiness

*Skills: observability, deployment, CI for AI systems, responsible AI*

- [ ] Tracing, logging and token/cost monitoring
- [ ] Automated tests, with CI that runs the evals on every change
- [ ] Dockerize and deploy
- [ ] Monitoring and error handling
- [ ] Privacy, consent and data deletion controls
- [ ] Review content and safety behaviour with qualified experts

### Later: when the evals show a need

These are worth building only once a measured problem calls for them:

- [ ] Query rewriting and hybrid search (vector + BM25), if informal questions retrieve poorly
- [ ] Metadata filtering by age group and topic, if answers mix up age ranges
- [ ] Specialist workflows for specific topics, if one topic consistently scores low
- [ ] Tool calling, for features that need it (e.g. a daily routine planner)
- [ ] Activity recommendations and insights from conversation history

## Knowledge sources

| Publisher | Pages |
|---|---|
| CDC: Essentials for Parenting Toddlers and Preschoolers | Emotion coaching, responding to behaviour, communication, routines and rules |
| CDC: Positive Parenting Tips | Toddlers (2–3), preschoolers (3–5) |
| American Academy of Pediatrics (HealthyChildren.org) | Temper tantrums |
| UNICEF India | Early childhood development parenting guide |

All content belongs to its original publishers and is used here for non-commercial learning purposes. Answers link back to the source pages.
