from fastapi import APIRouter, Depends, HTTPException

from app.agent.workflow import AgenticRAGWorkflow
from app.core.container import get_agent_workflow, get_rag_service
from app.schemas.query import QueryRequest, SearchRequest
from app.services.rag_service import RAGService

router = APIRouter(prefix="/api", tags=["Search & Agentic RAG"])


@router.post("/search")
def vector_search(
    req: SearchRequest,
    rag_service: RAGService = Depends(get_rag_service),
):
    """Pure vector search retrieval without LLM response generation."""
    try:
        results = rag_service.vector_search(
            query=req.query,
            limit=req.limit,
            num_candidates=req.num_candidates,
        )
        return {"query": req.query, "count": len(results), "results": results}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/query")
def rag_query(
    req: QueryRequest,
    agent_workflow: AgenticRAGWorkflow = Depends(get_agent_workflow),
):
    """Agentic RAG query pipeline powered by LangGraph StateGraph."""
    try:
        return agent_workflow.ask(
            question=req.query,
            limit=req.limit,
            model=req.model,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/agent/info")
def get_agent_info(
    agent_workflow: AgenticRAGWorkflow = Depends(get_agent_workflow),
):
    """Information on Agentic RAG architecture and routing graph."""
    return agent_workflow.info()
