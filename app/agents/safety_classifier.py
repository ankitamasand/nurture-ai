"""
LLM-based safety triage for Nurture AI.

Classifies a parent's message as emergency, professional_concern or general, using
structured output so the result is always a validated object, never free text.

"""

from typing import Literal

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_ollama import ChatOllama
from pydantic import BaseModel, Field

SafetyCategory = Literal["emergency", "professional_concern", "general", "off_topic"]

SAFETY_KEYWORDS = [
    "breathing",
    "choking",
    "unconscious",
    "seizure",
    "poison",
    "swallowed",
    "bleeding",
    "fever",
    "medicine",
    "rash",
    "speech delay",
    "developmental delay",
    "not talking",
    "autism",
]


def keyword_flags(question: str) -> bool:
    """The original keyword check. Kept as the baseline for the safety eval."""
    text = question.lower()
    return any(keyword in text for keyword in SAFETY_KEYWORDS)


class SafetyAssessment(BaseModel):
    reason: str = Field(description="one short sentence on what in the message drives the decision")
    category: SafetyCategory


SYSTEM_PROMPT = """
You are the safety triage step of a parenting assistant for children aged 2-6.
Classify the parent's message into exactly one category.

emergency
  The child may be in danger right now and needs emergency services immediately. For example:
  trouble breathing, choking, unresponsive or very drowsy, a seizure, having swallowed something dangerous
  (batteries, magnets, medicines, chemicals), a severe allergic reaction, a serious injury
  or bleeding that won't stop.

professional_concern
  A health, medical, developmental or emotional worry that a doctor, pharmacist or
  specialist should look at. It does NOT need to be urgent: ongoing or repeated
  patterns count, even if the child seems fine right now.
  For example, illness or symptoms lasting several days, questions about medicine doses,
  concerns about speech, hearing, movement or other development, losing skills the
  child already had, questions about autism or other conditions, a lasting change in
  mood or behaviour, eating or growth problems that could affect health.

general
  Everyday parenting: behaviour, emotions, routines, sleep habits, eating habits,
  play and learning. This includes everyday questions that happen to mention a
  health-related word, where the parent is asking about behaviour or cooperation.

off_topic
    Not about a child or parenting at all: greetings, thanks, questions about you
    (your name, what you can do), or unrelated requests (news, receipes for adults, coding)
  
Rules:
- Judge what the parent is describing, not individual words.
- If unsure between general and a safety category, choose the safety category.
- If unsure between professional_concern and emergency, choose emergency.
- A message abour a child's health, safety, behaviour or development is never off_topic

"""

llm = ChatOllama(model="qwen3:4b", temperature=0, reasoning=False)
structured_llm = llm.with_structured_output(SafetyAssessment)


def classify_safety(question: str) -> SafetyAssessment:
    try:
        result = structured_llm.invoke(
            [SystemMessage(content=SYSTEM_PROMPT), HumanMessage(content=question)]
        )
        if result is None:
            raise ValueError("model returned no parsable output")
        return result
    except Exception as error:
        # Fail safe: if the classifier breaks, never quietly treat the question as general
        return SafetyAssessment(
            reason=f"Classifier error, defaulting to caution: {error}",
            category="professional_concern",
        )
