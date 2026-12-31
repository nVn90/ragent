from fastapi import APIRouter

from app.api.routes import documents, evaluation, health, ingest, query

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(ingest.router)
api_router.include_router(query.router)
api_router.include_router(documents.router)
api_router.include_router(evaluation.router)
