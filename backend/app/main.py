from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.api.routes import api_router
from app.core.container import get_container


def _mount_frontend(app: FastAPI, static_dir: Path) -> None:
    """Serve the built React/Vite SPA from root while keeping /api/* strictly API-only."""
    assets_dir = static_dir / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    index_file = static_dir / "index.html"

    @app.get("/", include_in_schema=False)
    def serve_root():
        return FileResponse(index_file)

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")

        candidate = (static_dir / full_path).resolve()
        if candidate.is_relative_to(static_dir) and candidate.is_file():
            return FileResponse(candidate)

        return FileResponse(index_file)


def create_app() -> FastAPI:
    """Application factory creating and configuring the FastAPI instance."""
    container = get_container()

    app = FastAPI(
        title="AgenticRAG with PostgreSQL pgvector & OpenAI API",
        description="Interactive FastAPI wrapper over PostgreSQL pgvector and OpenAI Agentic RAG pipeline",
        version="1.0.0",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=container.settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(api_router)

    static_dir = container.settings.resolve_static_dir()
    if static_dir is not None:
        _mount_frontend(app, static_dir)
    else:
        @app.get("/", tags=["Health & Config"])
        def root():
            return {
                "service": "RAG with PostgreSQL pgvector API",
                "status": "online",
                "docs": "/docs",
            }

    return app


app = create_app()
