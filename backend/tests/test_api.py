"""Smoke tests against the FastAPI app (requires live PostgreSQL pgvector & OpenAI credentials)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def run_smoke_tests() -> None:
    print("1. Testing GET /api/health & GET /api/status...")
    print("Health:", client.get("/api/health").status_code)
    res = client.get("/api/status")
    print("Status code:", res.status_code)
    status_data = res.json()
    print("DB Connected:", status_data.get("db_connected"))
    print("Vector Store:", status_data.get("vector_store"))
    print("Document Count:", status_data.get("document_count"))
    print("Index Ready:", status_data.get("index_ready"))

    print("\n2. Testing POST /api/search...")
    search_res = client.post(
        "/api/search",
        json={"query": "pgvector cosine search", "limit": 2, "num_candidates": 100},
    )
    print("Search status:", search_res.status_code)
    print("Results returned:", search_res.json().get("count"))

    print("\n3. Testing POST /api/query - Direct Generation Route...")
    direct_res = client.post(
        "/api/query",
        json={"query": "Hello! What can you help me with?", "limit": 2, "model": "gpt-4o"},
    )
    print("Direct query status:", direct_res.status_code)
    print("Route taken:", direct_res.json().get("route_taken"))

    print("\n4. Testing POST /api/query - Agentic RAG Retrieval Route...")
    rag_res = client.post(
        "/api/query",
        json={"query": "What is in the uploaded document?", "limit": 2, "model": "gpt-4o"},
    )
    print("RAG query status:", rag_res.status_code)
    print("Route taken:", rag_res.json().get("route_taken"))

    print("\n5. Testing GET /api/agent/info...")
    info_res = client.get("/api/agent/info")
    print("Agent info status:", info_res.status_code, info_res.json())

    print("\n6. Testing GET /api/evaluate/dataset...")
    dataset_res = client.get("/api/evaluate/dataset")
    print("Dataset status:", dataset_res.status_code)
    print("Benchmark samples loaded:", dataset_res.json().get("total_count"))

    print("\n7. Testing POST /api/evaluate/query...")
    eval_query_res = client.post(
        "/api/evaluate/query",
        json={
            "question": "What is PostgreSQL pgvector?",
            "predicted_answer": "pgvector is a PostgreSQL extension for storing vector embeddings and performing fast similarity search.",
            "ground_truth": "pgvector enables storing embeddings and running cosine/L2 similarity search using HNSW or IVFFlat indexes in PostgreSQL.",
            "context_documents": [
                "pgvector is an open-source vector similarity search extension for PostgreSQL supporting HNSW and IVFFlat indexes."
            ],
        },
    )
    print("Eval query status:", eval_query_res.status_code)
    print("Evaluation Overall Score:", eval_query_res.json().get("overall_score"))

    print("\n8. Testing LangSmith status...")
    ls_res = client.get("/api/evaluate/langsmith/status")
    print("LangSmith status code:", ls_res.status_code, ls_res.json())


if __name__ == "__main__":
    run_smoke_tests()
