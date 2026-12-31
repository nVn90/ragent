from typing import Optional
from pydantic import BaseModel, Field


class SearchRequest(BaseModel):
    query: str = Field(..., examples=["What is pgvector cosine similarity search?"])
    limit: int = Field(5, ge=1, le=20)
    num_candidates: int = Field(100, ge=10, le=1000)


class QueryRequest(BaseModel):
    query: str = Field(..., examples=["What is Retrieval-Augmented Generation?"])
    limit: int = Field(5, ge=1, le=20)
    model: Optional[str] = Field("gpt-4o", examples=["gpt-4o"])
