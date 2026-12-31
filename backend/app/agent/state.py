from typing import Any, Dict, List, TypedDict


class AgentState(TypedDict):
    """State passed between LangGraph nodes in the Agentic RAG workflow."""

    question: str
    documents: List[Dict[str, Any]]
    answer: str
    need_retrieval: bool
    decision_reason: str
    route_taken: str
    steps_taken: List[str]
    limit: int
    model: str
    latency_seconds: float
