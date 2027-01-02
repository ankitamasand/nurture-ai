import logging
import uuid
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from langchain_core.messages import HumanMessage

from app.agents.parenting_coach import parenting_graph
from app.api.auth import router as auth_router
from app.db.database import init_db

init_db()

api = FastAPI(title="Nurture AI")

api.include_router(auth_router)

logger = logging.getLogger(__name__)
CHECKPOINT_DB = "data/checkpoints.sqlite"


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    child_age: str = Field(min_length=1, max_length=20)
    thread_id: Optional[str] = Field(default=None, max_length=64)  # None -> new conversation


class Source(BaseModel):
    id: str
    title: str
    publisher: str
    age_group: str
    url: str
    excerpt: str


# Mirrors the agent's CoachAnswer, kept separate on purpose: this is the contract with the
# frontend, and the agent's schema should be free to change without breaking it
class AnswerPoint(BaseModel):
    text: str
    source_ids: list[str]


class AnswerParts(BaseModel):
    intro: str
    points: list[AnswerPoint]
    ideas: list[str]
    limits: Optional[str] = None
    follow_ups: list[str] = []  # questions the parent might ask next, written by the coach
    follo_ups: list[str] = []


class ChatResponse(BaseModel):
    thread_id: str
    answer: str  # markdown, always present
    answer_parts: Optional[AnswerParts] = (
        None  # None for concern/emergency or the free-text fallback
    )
    category: str  # the UI needs this to show the emergency card
    sources: list[Source]
    activity_ids: list[str] = []  # activities the find_activities tool picked, best first
    book_ids: list[str] = []  # books recommend_books picked




api.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@api.get("/health")
def health():
    return {"status": "ok"}


@api.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    thread_id = request.thread_id or str(uuid.uuid4())
    config = {"configurable": {"thread_id": thread_id}}
    try:
        result = parenting_graph.invoke(
            {
                "messages": [HumanMessage(content=request.question)],  # appended to history
                "question": request.question,
                "search_query": "",
                "child_age": request.child_age,
                "child_profile": {},
                "category": "",
                "context": "",
                "answer": "",
                "answer_parts": None,
                "sources": [],
                "safety_reason": "",
                "safety_text": "",
                "activities": [],  # reset each turn: the checkpointer would otherwise carry the last turn's picks
                "books": [],
                "retry_feedback": "",  # same reason: a retry count must not leak into the next question
                "retries": 0,
            },
            config,
        )
    except Exception:
        # Full details go to the server log; the parent only sees a friendly message
        logger.exception("Graph failed for /chat")
        raise HTTPException(
            status_code=503,
            detail="Nurture is temporarily unavailable. Please try again in a moment.",
        )

    return ChatResponse(
        thread_id=thread_id,
        answer=result["answer"],
        answer_parts=result.get("answer_parts"),
        category=result["category"],
        sources=result.get("sources", []),
        activity_ids=[a["id"] for a in result.get("activities") or []],
        book_ids=[b["id"] for b in result.get("books") or []],
    )
