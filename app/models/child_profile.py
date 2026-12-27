from typing import Optional
from pydantic import BaseModel, Field


class ChildProfile(BaseModel):
    name: Optional[str] = None
    age: str
    interests: list[str] = Field(default_factory=list)
    challenges: list[str] = Field(default_factory=list)
    preferences: list[str] = Field(default_factory=list)
    routines: list[str] = Field(default_factory=list)
