import time
from typing import Any, Dict, Optional

from langgraph.graph import END, StateGraph

from app.agent.nodes import AgentNodes, should_retrieve
from app.agent.router import QueryRouter
from app.agent.state import AgentState
from app.domain.interfaces import EmbeddingProvider, LLMProvider, VectorStore


class AgenticRAGWorkflow:
    """Compiles and runs the LangGraph StateGraph for Agentic RAG."""

    def __init__(
        self,
        embedding_provider: EmbeddingProvider,
        vector_store: VectorStore,
        llm_provider: LLMProvider,
    ) -> None:
        self._llm = llm_provider
        router = QueryRouter(llm_provider=llm_provider, vector_store=vector_store)
        nodes = AgentNodes(
            router=router,
            embedding_provider=embedding_provider,
            vector_store=vector_store,
            llm_provider=llm_provider,
        )
        self._graph = self._compile(nodes)

    @staticmethod
    def _compile(nodes: AgentNodes):
        workflow = StateGraph(AgentState)
        workflow.add_node("decide", nodes.decide_retrieval)
        workflow.add_node("retrieve", nodes.retrieve_documents)
        workflow.add_node("generate", nodes.generate_answer)
        workflow.set_entry_point("decide")
        workflow.add_conditional_edges(
            "decide",
            should_retrieve,
            {"retrieve": "retrieve", "generate": "generate"},
        )
        workflow.add_edge("retrieve", "generate")
        workflow.add_edge("generate", END)
        return workflow.compile()

    def ask(
        self,
        question: str,
        limit: int = 5,
        model: Optional[str] = None,
    ) -> Dict[str, Any]:
        start_time = time.time()
        chosen_model = model or self._llm.default_model

        initial_state: AgentState = {
            "question": question,
            "documents": [],
            "answer": "",
            "need_retrieval": False,
            "decision_reason": "",
            "route_taken": "direct_generation",
            "steps_taken": [],
            "limit": limit,
            "model": chosen_model,
            "latency_seconds": 0.0,
        }

        result = self._graph.invoke(initial_state)
        duration = time.time() - start_time

        return {
            "query": question,
            "answer": result.get("answer", ""),
            "need_retrieval": result.get("need_retrieval", False),
            "decision_reason": result.get("decision_reason", ""),
            "route_taken": result.get("route_taken", "direct_generation"),
            "steps_taken": result.get("steps_taken", []),
            "retrieved_context": result.get("documents", []),
            "context_count": len(result.get("documents", [])),
            "model_used": chosen_model,
            "latency_seconds": round(duration, 3),
        }

    @staticmethod
    def info() -> Dict[str, Any]:
        return {
            "framework": "LangGraph",
            "pattern": "Agentic RAG with Conditional Routing",
            "nodes": ["decide", "retrieve", "generate"],
            "conditional_edge": "should_retrieve -> ['retrieve', 'generate']",
            "reference": "Native LangGraph StateGraph Engine",
            "description": (
                "Evaluates user query and conditionally triggers PostgreSQL (pgvector) "
                "retrieval only when external domain context is required."
            ),
        }
