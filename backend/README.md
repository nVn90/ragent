# AgenticRAG Backend

FastAPI orchestration layer for an Agentic Retrieval-Augmented Generation (RAG) system powered by **PostgreSQL (`pgvector`)**, **OpenAI**, and **LangGraph**, organized with SOLID principles.

## Architecture (SOLID)

```text
backend/
├── main.py                     # Thin ASGI entrypoint (`uvicorn main:app`)
├── app/
│   ├── main.py                 # App factory, CORS, API routers, integrated SPA serving
│   ├── core/                   # Settings (.env), DI container, TaskStore
│   ├── domain/                 # Abstract contracts (VectorStore, EmbeddingProvider, LLMProvider, DocumentParser, Evaluator)
│   ├── schemas/                # Pydantic request/response models
│   ├── infrastructure/         # PgVectorStore, OpenAI providers, LangChainWebLoader, LangSmithService
│   ├── ingestion/              # ParserRegistry + IngestionService + format parsers (pdf, docx, excel, sqlite, csv, json, text, zip)
│   ├── agent/                  # LangGraph StateGraph workflow (state, router, nodes, workflow)
│   ├── evaluation/             # Benchmark dataset, 5 evaluators, Evaluator-Optimizer loop, EvaluationService
│   ├── services/               # Thin RAGService facade
│   └── api/routes/             # Domain routers (health, ingest, query, documents, evaluation)
└── tests/
    └── test_api.py             # Smoke test script
```

## Features

- **Agentic RAG Engine**: LangGraph `StateGraph` dynamically decides whether a query requires `pgvector` retrieval or direct LLM generation.
- **PostgreSQL + `pgvector` Storage**: Stores exact float32 `vector(3072)` embeddings with JSONB metadata and an HNSW `halfvec(3072)` cosine expression index (supporting >2,000 dimensions; uses plain `vector_cosine_ops` for `<= 2000` dims).
- **Universal Data Ingestion**: Pluggable parser strategies supporting PDF, Word (`.docx`/`.doc`), Excel (`.xlsx`/`.xls`), CSV, JSON, SQLite (`.db`/`.sqlite`/`.sqlite3`), ZIP (depth & entry limited), plain text/code, directories, and web URLs.
- **5-Metric Evaluation & LangSmith**: Groundedness, Relevance, Retrieval Relevance, Concision, Correctness, Evaluator-Optimizer refinement loop, benchmark runner, and LangSmith Cloud integration.
- **Integrated SPA Hosting**: Serves the compiled React/Vite frontend at `/` when `STATIC_DIR`, `backend/static`, or `frontend/dist` is present.

## Getting Started

### Prerequisites

- Python 3.12+
- PostgreSQL 16 with `pgvector` extension (or Docker via `docker compose up --build` from the repo root)

### Local Setup

1. Create and activate a virtual environment:
   ```bash
   python -m venv .venv
   # Windows
   .\.venv\Scripts\activate
   # Linux/Mac
   source .venv/bin/activate
   ```

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Copy `.env.example` to `.env` and fill in your credentials:
   ```env
   POSTGRES_DB=rag
   POSTGRES_USER=rag_user
   POSTGRES_PASSWORD=your_strong_password
   DATABASE_URL=postgresql://rag_user:your_strong_password@127.0.0.1:5432/rag
   TABLE_NAME=rag_documents
   INDEX_NAME=rag_documents_embedding_hnsw_idx
   OPENAI_API_KEY=your_openai_api_key
   ```

4. Run the API:
   ```bash
   uvicorn main:app --host 127.0.0.1 --port 8000 --reload
   ```

- Health check: `http://127.0.0.1:8000/api/health`
- API docs: `http://127.0.0.1:8000/docs`
- Production VPS deployment: see [../DEPLOY.md](../DEPLOY.md).
