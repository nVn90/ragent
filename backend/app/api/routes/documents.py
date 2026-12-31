from fastapi import APIRouter, Depends, HTTPException

from app.core.container import get_rag_service
from app.services.rag_service import RAGService

router = APIRouter(prefix="/api/documents", tags=["Documents"])


@router.get("")
def list_documents(
    skip: int = 0,
    limit: int = 20,
    rag_service: RAGService = Depends(get_rag_service),
):
    """List indexed document chunks from PostgreSQL (pgvector)."""
    try:
        return rag_service.list_documents(skip=skip, limit=limit)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.delete("")
def clear_documents(rag_service: RAGService = Depends(get_rag_service)):
    """Clear all indexed document chunks from PostgreSQL (pgvector)."""
    try:
        return rag_service.clear_documents()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
