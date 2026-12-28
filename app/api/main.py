import logging
import uuid
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from langchain_core.messages import HumanMessage

from app.agents.parenting_coach import parenting_graph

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


class ChatResponse(BaseModel):
    thread_id: str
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
                "sources": [],
                "safety_reason": "",
                "safety_text": "",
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
        category=result["category"],
        sources=result.get("sources", []),
    )
