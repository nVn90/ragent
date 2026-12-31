import time
from typing import Any, Dict, List, Optional

from app.domain.interfaces import EmbeddingProvider, LLMProvider, VectorStore


class RAGService:
    """Thin facade for status checks, index management, vector search, and document CRUD."""

    def __init__(
        self,
        vector_store: VectorStore,
        embedding_provider: EmbeddingProvider,
        llm_provider: LLMProvider,
    ) -> None:
        self._store = vector_store
        self._embeddings = embedding_provider
        self._llm = llm_provider

    def update_credentials(
        self,
        database_url: Optional[str] = None,
        api_key: Optional[str] = None,
    ) -> None:
        if database_url:
            self._store.update_connection_url(database_url)
        if api_key:
            self._llm.update_api_key(api_key)

    def get_status(self) -> Dict[str, Any]:
        store_health = self._store.health()
        return {
            **store_health,
            "openai_ready": self._llm.is_ready,
            "embedding_model": self._embeddings.model_name,
            "embedding_dimensions": self._embeddings.dimensions,
            "default_llm": self._llm.default_model,
            "agentic_rag": True,
            "workflow_engine": "LangGraph StateGraph",
        }

    def ensure_search_index(self) -> Dict[str, Any]:
        return self._store.ensure_search_index(self._embeddings.dimensions)

    def vector_search(
        self,
        query: str,
        limit: int = 5,
        num_candidates: int = 100,
    ) -> List[Dict[str, Any]]:
        query_embedding = self._embeddings.embed(query)
        return self._store.vector_search(
            query_embedding=query_embedding,
            limit=limit,
            num_candidates=num_candidates,
        )

    def generate_rag_answer(
        self,
        query: str,
        limit: int = 5,
        model_name: Optional[str] = None,
    ) -> Dict[str, Any]:
        start_time = time.time()
        retrieved_docs = self.vector_search(query, limit=limit)
        context_str = " \n\n".join(doc.get("text", "") for doc in retrieved_docs)
        prompt = f"""Answer the following question based on the context provided:
Context: 
{context_str}

Question: {query}
"""
        model = model_name or self._llm.default_model
        system_prompt = (
            "You are a helpful and knowledgeable AI assistant answering questions based strictly "
            "on the retrieved context from PostgreSQL (pgvector). Cite or highlight context facts accurately."
        )
        answer = self._llm.generate(
            prompt=prompt, system_prompt=system_prompt, model=model
        )
        return {
            "query": query,
            "answer": answer,
            "retrieved_context": retrieved_docs,
            "context_count": len(retrieved_docs),
            "model_used": model,
            "latency_seconds": round(time.time() - start_time, 3),
        }

    def list_documents(self, skip: int = 0, limit: int = 20) -> Dict[str, Any]:
        return self._store.list_documents(skip=skip, limit=limit)

    def clear_documents(self) -> Dict[str, Any]:
        return self._store.clear_documents()
