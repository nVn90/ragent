# Dockerfile & `.dockerignore` Templates

## 1. Integrated Single-Container App (React/Vite Frontend + FastAPI Backend)

Place `Dockerfile` and `.dockerignore` at the repository root. FastAPI serves `/app/static` at `/` and `/api/*` for the API.

```dockerfile
# syntax=docker/dockerfile:1

# Stage 1: Build React / Vite frontend
FROM node:22-alpine AS frontend-builder
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Install Python dependencies into an isolated venv
FROM python:3.12-slim AS backend-builder
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /build
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
COPY backend/requirements.txt ./requirements.txt
RUN pip install --upgrade pip && pip install -r requirements.txt

# Stage 3: Minimal non-root runtime
FROM python:3.12-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/opt/venv/bin:$PATH" \
    STATIC_DIR=/app/static
RUN groupadd --system appgroup && useradd --system --gid appgroup --create-home appuser
WORKDIR /app
COPY --from=backend-builder /opt/venv /opt/venv
COPY backend/main.py ./main.py
COPY backend/app ./app
COPY --from=frontend-builder /frontend/dist ./static
RUN chown -R appuser:appgroup /app
USER appuser
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health')" || exit 1
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers", "--forwarded-allow-ips=*"]
```

### Root `.dockerignore`

```dockerignore
.env
.env.*
backend/.env
backend/.env.*
frontend/.env
frontend/.env.*
!**/.env.example
.git/
.github/
.gitignore
.agents/
.vscode/
.idea/
*.md
backend/.venv/
backend/venv/
backend/tests/
**/__pycache__/
**/*.py[cod]
**/.pytest_cache/
frontend/node_modules/
frontend/dist/
*.local
*.log
Dockerfile
.dockerignore
docker-compose*.yml
```

## 2. FastAPI Static SPA Mounting Pattern

Register API routers **before** mounting the SPA fallback, keep `/api/*` returning JSON `404`, and guard against path traversal:

```python
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

def mount_frontend(app: FastAPI, static_dir: Path) -> None:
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
```
