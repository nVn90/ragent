from typing import List
from pydantic import BaseModel, Field


class IngestSampleRequest(BaseModel):
    chunk_size: int = Field(400, ge=100, le=4000)
    chunk_overlap: int = Field(20, ge=0, le=500)


class IngestDirectoryRequest(BaseModel):
    directory_path: str = Field(..., examples=["d:/Development/rag_webapp/backend"])
    chunk_size: int = Field(400, ge=100, le=4000)
    chunk_overlap: int = Field(20, ge=0, le=500)


class IngestUrlRequest(BaseModel):
    urls: List[str] = Field(
        ...,
        examples=[["https://lilianweng.github.io/posts/2023-09-18-rag/"]],
    )
    chunk_size: int = Field(400, ge=100, le=4000)
    chunk_overlap: int = Field(20, ge=0, le=500)
