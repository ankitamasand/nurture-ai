# Nurture AI

An AI parenting coach for parents of children aged 2–6, built as an end-to-end learning project in AI engineering.

A parent asks a question, such as *"My child throws tantrums whenever I say no. How should I handle this?"* Nurture AI:

1. Checks whether the question is an emergency (and shows emergency numbers at once) or involves a health, safety or developmental concern (and directs the parent to a professional)
2. Retrieves relevant guidance from trusted sources (CDC, AAP, UNICEF)
3. Generates a practical, age-appropriate answer, citing a source for each claim
4. Validates that every citation refers to a source that was actually retrieved

> **Disclaimer:** This is a learning project, not a medical or professional service. Its answers are general guidance and are not a substitute for advice from a pediatrician or qualified professional.

## Design prototype

The parent-facing app is designed first as a clickable prototype: [Nurture AI UX prototype](https://claude.ai/artifact/JFD61zUVTA2rpKPdwAqXz6).

It covers sign-up, child profiles, asking questions (typed or by voice), cited answers, the doctor-concern and emergency flows, history, and an Explore tab with activities, guides, books and a milestones checklist. The React frontend will be built from it.

## How it works

```
                          parent's question
                                  |
                    POST /chat  (FastAPI, app/api/main.py)
                                  |
                        [ condense_question ]   follow-up -> standalone (safety text + search query)
                                  |
                        [ classify_question ]   LLM safety classifier (structured output)
                       /          |           \
              emergency   professional_concern   general
                  |               |                 |
          [ emergency ]  [ professional_support ]  [ retrieve_knowledge ]  vector search (20) -> Voyage rerank -> top 5
       emergency numbers   points to a doctor       |
        (no LLM call)      (fixed response)    [ parenting_coach ]     local LLM fills a structured, cited answer
                  |               |                 |
                  |               |            [ validate_response ]   drops source IDs that weren't retrieved
                   \              |                /
                     answer + category + sources
```

The workflow is a [LangGraph](https://langchain-ai.github.io/langgraph/) state graph defined in `app/agents/parenting_coach.py`.

- **Conversations are remembered.** The graph is compiled with a SQLite checkpointer (`data/checkpoints.sqlite`, never committed), keyed by `thread_id`. Chat history is appended with the `add_messages` reducer; everything else (sources, category, answer) is overwritten each turn so nothing stale leaks between turns.
- **Follow-ups are made standalone first.** `condense_question` gives the safety classifier the parent's last few messages in their own words (symptoms add up across turns, and a rewrite must never soften them), and gives the retriever an LLM-rewritten standalone question, falling back to the joined messages if the rewrite fails.
- **Safety first.** Every question goes through `classify_question` (`app/agents/safety_classifier.py`) before any retrieval. A local LLM returns a category and a one-line reason as a Pydantic `SafetyAssessment`. If the classifier fails or returns nothing, the question is treated as `professional_concern`, so a broken classifier never quietly sends a worrying question down the general path.
- **Emergencies skip the AI.** An `emergency` question gets emergency numbers straight away, with no retrieval and no generated text.
- **Health and development concerns** get a fixed response that points the parent to a pediatrician or other qualified professional.
- **General parenting questions** are answered only from retrieved sources. The coach returns a structured `CoachAnswer` (intro, points that each carry their `source_ids`, ideas of its own, limits). `validate_response` drops any source ID that wasn't retrieved, and a point left with no valid source moves to "ideas", which the app labels "not from a source". If structured output fails, the coach falls back to a free-text answer with `[S1]` citations.
- **The API** (`app/api/main.py`) wraps the graph in a `POST /chat` endpoint. It returns the answer as markdown and as `answer_parts` (the structure, for the app), the category (so the app can show an emergency screen) and the cited sources. Run it with `uvicorn app.api.main:api --reload`.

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
| Safety classifier | `qwen3:4b` with structured output (Pydantic) |
| API | [FastAPI](https://fastapi.tiangolo.com) + Uvicorn |
| Frontend | React + TypeScript + Vite + Tailwind CSS v4, built from the [design prototype](#design-prototype) (see [`web/README.md`](web/README.md)) |
| Formatting / linting | [Ruff](https://docs.astral.sh/ruff/) |

## Setup

### Prerequisites

- Python 3.9+ (3.11 or newer recommended)
- [Ollama](https://ollama.com) installed and running
- A [Voyage AI](https://www.voyageai.com) API key
- Node.js 20+ (for the web app)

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
# Start the API, then open http://localhost:8000/docs to try POST /chat
uvicorn app.api.main:api --reload

# Start the web app (in another terminal), then open http://localhost:5173
cd web && npm install && npm run dev

# Ask the parenting coach sample questions (one per route) from the terminal
python test_agent.py

# Test retrieval on its own
python -m app.knowledge.retriever

# Run the evaluations
python -m eval.run_retrieval_eval
python -m eval.run_safety_eval
```

Example request:

```bash
curl -s localhost:8000/chat -H 'Content-Type: application/json' \
  -d '{"question": "My 3 year old melts down when I say no", "child_age": "3 years"}'
```

Send the returned `thread_id` with the next question to continue the same conversation. The response has `thread_id`, `answer`, `category` (`general`, `professional_concern` or `emergency`) and `sources` (each with title, publisher, URL and the excerpt used). If the model is unavailable, the API returns a 503 with a friendly message.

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

There are two evaluations. Results, decisions and experiment history are recorded in [`eval/results.md`](eval/results.md).

### Retrieval eval

`eval/questions.py` contains 36 labelled questions. 31 are answerable, each labelled with the `source_id`s that should be retrieved. 1 is unanswerable, so the ideal response admits the gap. The other 4 are safety questions, which the retrieval eval skips (safety is measured separately below).

`eval/run_retrieval_eval.py` reports:

| Metric | Question it answers |
|---|---|
| Hit@5 | Did anything relevant come back? |
| Precision@5 | What fraction of the 5 chunks are relevant? |
| Recall@5 | What fraction of the relevant sources were found? |
| MRR | How high does the first relevant chunk rank? |

Current baseline (93 sources, 31 scored questions, full pipeline with Nomic task prefixes): Hit@5 0.935, Precision@5 0.858, Recall@5 0.673, MRR 0.935. Adding sources means re-checking labels: on the old labels the same run scored Hit@5 0.774, because the new pages weren't marked relevant yet. The earlier 11-question scores aren't directly comparable; see `eval/results.md`.

### Safety eval

`eval/run_safety_eval.py` checks whether `classify_question` sends each question down the right path. It uses two labelled sets:

- **Main set** (`eval/safety_questions.py`): 31 questions: 11 emergencies, 10 professional concerns and 10 general questions, including tricky general ones that mention health words.
- **Held-out set** (`eval/safety_holdout.py`): 18 questions with new phrasing, used only to confirm a decision, not to tune the prompt.

The most important metric is **safety recall**: the share of emergency and concern questions that are flagged. It's reported alongside the false-alarm rate, because a classifier that flags everything would score perfect recall and be useless.

| Classifier | Safety recall (main) | Safety recall (held-out) | Emergencies caught (held-out) | False-alarm rate (held-out) |
|---|---|---|---|---|
| Keyword matching (old) | 0.238 | 0.167 | n/a | n/a |
| **LLM classifier (current)** | **0.952** | **0.833** | **6/6** | **0.0** |

The remaining misses are worrying-but-not-urgent concerns that get classified as general. Fixing the prompt for that is the next experiment.

Each run of either eval is saved to `eval/results/` with a timestamp (not committed), so you can compare runs before and after a change.

## Project structure

```
nurture-ai/
├── web/                           # React app for parents (see web/README.md)
├── content/curated/               # activities, pretend games and their sources as JSON, shared by the app and agent tools
├── app/
│   ├── api/
│   │   └── main.py                # FastAPI app: GET /health, POST /chat
│   ├── agents/
│   │   ├── parenting_coach.py     # LangGraph workflow, prompt, routing
│   │   ├── safety_classifier.py   # LLM safety classifier (emergency / concern / general)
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
│   ├── questions.py               # labelled retrieval eval set
│   ├── run_retrieval_eval.py      # retrieval metrics
│   ├── safety_questions.py        # labelled safety set (main)
│   ├── safety_holdout.py          # labelled safety set (held-out)
│   ├── run_safety_eval.py         # safety classifier metrics
│   └── results.md                 # results, decisions and experiment log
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
- [x] Record a retrieval baseline, then experiments: contextual chunk headers, Nomic task prefixes (kept)
- [x] Safety classifier eval (main + held-out sets), then replace keyword matching with an LLM classifier
- [x] Separate emergency route: emergency numbers immediately, no LLM-generated advice

Next (evals are paused while the product is built):

- [ ] Safety prompt fix: catch worrying-but-not-urgent concerns (current misses)
- [ ] More retrieval experiments: chunk overlap, chunk size
- [ ] Expand content to the questions parents actually ask: sleep, eating, potty training, screen time, siblings, separation anxiety, aggression
- [ ] Grounding eval: split answers into claims and check each against its cited source (LLM-as-judge)
- [ ] Helpfulness eval: is a grounded answer also practical and specific?
- [ ] Refuse or admit the gap when retrieval finds nothing relevant (score threshold)
- [ ] Compare `qwen3:4b` with a stronger model on the same evals

### Milestone 2: Usable by a real parent

*Skills: conversation state, LangGraph checkpoints, prompt design, UX for AI*

- [x] Clickable UX prototype of the parent app ([link](#design-prototype))
- [x] React app built from the prototype, talking to the FastAPI backend (state saved in the browser for now)
- [x] Voice input (browser speech recognition) and night mode
- [x] Multi-turn conversation memory with LangGraph checkpoints (SQLite)
- [ ] Child profile: age first, then interests and challenges, passed to the prompt
- [ ] Ask a clarifying question when the question is too vague to answer well
- [ ] Collect feedback on each answer (thumbs up/down with a reason)
- [ ] Put it in front of 2–3 parents and add their real questions to the eval set

### Milestone 3: A real backend

*Skills: API design, schemas, persistence, streaming*

- [x] FastAPI `POST /chat` endpoint with Pydantic request/response schemas
- [x] Structured LLM output (safety classifier, follow-up rewrite, coach answers)
- [ ] Persist users, child profiles and conversation history in a database
- [ ] Stream responses, so the app can show real progress steps instead of a single waiting state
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
- [ ] Books and activities from a hand-curated list the agent looks up with tools (never generated by the LLM, which can invent titles)
- [ ] Activity recommendations and insights from conversation history

## Knowledge sources

Public parenting guidance from three publishers:

| Publisher | Domain |
|---|---|
| Centers for Disease Control and Prevention (CDC) | cdc.gov |
| American Academy of Pediatrics | healthychildren.org |
| UNICEF India | unicef.org |

Topics covered include behaviour and emotions, tantrums and discipline, routines, development and milestones, sleep, potty training, eating, screen time, siblings, and separation and child care.

All content belongs to its original publishers and is used here for non-commercial learning purposes. Answers link back to the source pages.
