from fastapi import APIRouter, Depends, HTTPException

from app.core.container import get_rag_service
from app.schemas.common import UpdateConfigRequest
from app.services.rag_service import RAGService

router = APIRouter(tags=["Health & Config"])


@router.get("/api/health")
def health_check():
    """Lightweight liveness probe for Docker and CI/CD health checks."""
    return {
        "service": "RAG with PostgreSQL pgvector API",
        "status": "online",
        "docs": "/docs",
    }


@router.get("/api/status")
def get_status(rag_service: RAGService = Depends(get_rag_service)):
    """Retrieve database, index, and model configuration health."""
    try:
        return rag_service.get_status()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/api/index/create")
def create_index(rag_service: RAGService = Depends(get_rag_service)):
    """Ensure the pgvector HNSW search index exists in PostgreSQL."""
    try:
        return rag_service.ensure_search_index()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/api/config/update")
def update_credentials(
    req: UpdateConfigRequest,
    rag_service: RAGService = Depends(get_rag_service),
):
    """Update PostgreSQL DATABASE_URL or OpenAI API Key at runtime."""
    try:
        rag_service.update_credentials(
            database_url=req.database_url,
            api_key=req.openai_api_key,
        )
        return {"success": True, "status": rag_service.get_status()}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
