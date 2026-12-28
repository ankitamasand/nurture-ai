import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.agents.parenting_coach import parenting_graph

logger = logging.getLogger(__name__)


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    child_age: str = Field(min_length=1, max_length=20)


class Source(BaseModel):
    id: str
    title: str
    publisher: str
    age_group: str
    url: str
    excerpt: str


class ChatResponse(BaseModel):
    answer: str
    category: str  # the UI needs this to show the emergency card
    sources: list[Source]


api = FastAPI(title="Nurture AI")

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
    try:
        result = parenting_graph.invoke(
            {
                "question": request.question,
                "child_age": request.child_age,
                "child_profile": {},
                "category": "",
                "context": "",
                "answer": "",
                "sources": [],
                "safety_reason": "",
            }
        )
    except Exception:
        # Full details go to the server log; the parent only sees a friendly message
        logger.exception("Graph failed for /chat")
        raise HTTPException(
            status_code=503,
            detail="Nurture is temporarily unavailable. Please try again in a moment.",
        )

    return ChatResponse(
        answer=result["answer"],
        category=result["category"],
        sources=result.get("sources", []),
    )
