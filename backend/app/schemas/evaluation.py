from typing import Any, List, Optional
from pydantic import BaseModel, Field


class EvaluateQueryRequest(BaseModel):
    question: str
    answer: Optional[str] = None
    predicted_answer: Optional[str] = None
    retrieved_documents: Optional[List[Any]] = None
    context_documents: Optional[List[Any]] = None
    ground_truth: Optional[str] = None
    model: Optional[str] = "gpt-4o-mini"


class OptimizeAnswerRequest(BaseModel):
    question: str
    ground_truth: Optional[str] = None
    limit: int = Field(5, ge=1, le=20)
    model: Optional[str] = "gpt-4o"


class BenchmarkExperimentRequest(BaseModel):
    sample_size: int = Field(5, ge=1, le=30)
    model: Optional[str] = "gpt-4o"


class LangsmithConfigRequest(BaseModel):
    api_key: Optional[str] = None
    project: Optional[str] = "rag-evaluation"
    enable_tracing: Optional[bool] = None
    tracing: Optional[bool] = None


class LangsmithSyncRequest(BaseModel):
    dataset_name: Optional[str] = "RAG Chatbot Evaluation"
    api_key: Optional[str] = None


class LangsmithExperimentRequest(BaseModel):
    dataset_name: Optional[str] = "RAG Chatbot Evaluation"
    experiment_prefix: Optional[str] = "rag-doc-relevance"
    api_key: Optional[str] = None
    limit: Optional[int] = Field(5, ge=1, le=20)
