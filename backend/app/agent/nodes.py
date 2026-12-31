from app.agent.router import QueryRouter
from app.agent.state import AgentState
from app.domain.interfaces import EmbeddingProvider, LLMProvider, VectorStore


class AgentNodes:
    """LangGraph node handlers with explicitly injected dependencies (DIP)."""

    def __init__(
        self,
        router: QueryRouter,
        embedding_provider: EmbeddingProvider,
        vector_store: VectorStore,
        llm_provider: LLMProvider,
    ) -> None:
        self._router = router
        self._embeddings = embedding_provider
        self._store = vector_store
        self._llm = llm_provider

    def decide_retrieval(self, state: AgentState) -> AgentState:
        question = state["question"]
        model = state.get("model", self._llm.default_model)
        needs_retrieval, reason = self._router.classify(question, model=model)

        steps = list(state.get("steps_taken", []))
        label = "RAG Retrieval" if needs_retrieval else "Direct Generation"
        steps.append(f"decide: Routing evaluated -> {label} ({reason})")

        return {
            **state,
            "need_retrieval": needs_retrieval,
            "decision_reason": reason,
            "route_taken": "rag_retrieval" if needs_retrieval else "direct_generation",
            "steps_taken": steps,
        }

    def retrieve_documents(self, state: AgentState) -> AgentState:
        question = state["question"]
        limit = state.get("limit", 5)

        try:
            query_embedding = self._embeddings.embed(question)
            documents = self._store.vector_search(
                query_embedding=query_embedding,
                limit=limit,
            )
        except Exception as exc:
            print(f"Error during vector search in retrieve node: {exc}")
            documents = []

        steps = list(state.get("steps_taken", []))
        steps.append(
            f"retrieve: Fetched {len(documents)} document chunk(s) from PostgreSQL (pgvector)"
        )
        return {**state, "documents": documents, "steps_taken": steps}

    def generate_answer(self, state: AgentState) -> AgentState:
        question = state["question"]
        documents = state.get("documents", [])
        model = state.get("model", self._llm.default_model)
        steps = list(state.get("steps_taken", []))

        if documents:
            context = "\n\n".join(doc.get("text", "") for doc in documents)
            prompt = f"""Based on the following context, answer the question:
Context: {context}

Question: {question}
Answer:
"""
            system_prompt = (
                "You are a helpful and knowledgeable AI assistant answering questions based strictly on the retrieved context "
                "from PostgreSQL (pgvector). Cite or highlight context facts accurately and clearly."
            )
            steps.append(
                f"generate: Synthesized grounded answer using {len(documents)} context chunks via {model}"
            )
        else:
            prompt = f"Answer the following question: {question}"
            system_prompt = (
                "You are a helpful, conversational AI assistant. "
                "Provide a direct, accurate, and helpful response."
            )
            steps.append(
                f"generate: Synthesized direct response without RAG retrieval via {model}"
            )

        try:
            answer = self._llm.generate(
                prompt=prompt,
                system_prompt=system_prompt,
                model=model,
                temperature=0.2,
            )
        except Exception as exc:
            answer = f"Error generating answer: {exc}"

        return {**state, "answer": answer, "steps_taken": steps}


def should_retrieve(state: AgentState) -> str:
    """Conditional routing edge between 'retrieve' and 'generate'."""
    return "retrieve" if state.get("need_retrieval", False) else "generate"
