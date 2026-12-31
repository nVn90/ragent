# AgenticRAG Frontend

React 19 + Vite dashboard for exploring Agentic Retrieval-Augmented Generation (RAG) powered by **PostgreSQL (`pgvector`)**, **LangGraph**, and **OpenAI**.

## Structure

```text
frontend/src/
├── api/                    # Centralized fetch client & domain API modules
├── components/layout/      # Navbar, MetricsHeader, TaskToasts
├── constants/              # Supported formats, chat suggestions, eval samples
├── features/               # Domain slices (chat, vector-search, ingestion, documents, evaluation, architecture)
├── hooks/                  # useAtlasStatus, useBackgroundTasks
├── styles/                 # Global glassmorphic CSS
├── App.jsx
└── main.jsx
```

## Features

- **Agentic Chat Interface**: Routes queries between direct LLM generation and `pgvector` retrieval with expandable LangGraph execution traces and a context inspector.
- **Vector Explorer**: Runs raw cosine similarity queries against PostgreSQL (`pgvector`) with tunable Top-K and `hnsw.ef_search`, displaying the exact SQL executed.
- **Ingestion Pipeline**: Multi-file, folder, server directory, sample PDF, and URL scraping modes with background task status tracking.
- **Chunks Inspector**: Paginated table and modal viewer for `rag_documents` rows in PostgreSQL.
- **Evaluation Dashboard**: 5-metric LLM judge, Evaluator-Optimizer loop, benchmark experiments, and LangSmith Cloud integration.
- **Architecture Flow**: Interactive LangGraph routing diagram and `pgvector` HNSW index diagnostics.

## Getting Started

### Prerequisites

- Node.js 22+

### Development

```bash
npm install
npm run dev
```

Runs at `http://localhost:5173` (proxying `/api` to `http://127.0.0.1:8000`).

### Production Build

```bash
npm run lint
npm run build
```

In production, the root `Dockerfile` compiles `dist/` into `/app/static` so FastAPI serves both the SPA and `/api/*` from a single container (see [../DEPLOY.md](../DEPLOY.md)).
