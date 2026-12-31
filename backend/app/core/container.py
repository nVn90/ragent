from dataclasses import dataclass
from functools import lru_cache

from app.agent.workflow import AgenticRAGWorkflow
from app.core.config import Settings
from app.core.task_store import InMemoryTaskStore, TaskStore
from app.evaluation.evaluators import (
    ConcisionEvaluator,
    CorrectnessEvaluator,
    GroundednessEvaluator,
    RelevanceEvaluator,
    RetrievalRelevanceEvaluator,
)
from app.evaluation.optimizer import AnswerOptimizer
from app.evaluation.service import EvaluationService
from app.infrastructure.langsmith_client import LangSmithService
from app.infrastructure.pgvector_store import PgVectorStore
from app.infrastructure.openai_client import (
    OpenAIClientHolder,
    OpenAIEmbeddingProvider,
    OpenAILLMProvider,
)
from app.infrastructure.web_loader import LangChainWebLoader
from app.ingestion.registry import build_default_parser_registry
from app.ingestion.service import IngestionService
from app.services.rag_service import RAGService


@dataclass
class AppContainer:
    """Composition root wiring concrete implementations to abstractions (DIP)."""

    settings: Settings
    task_store: TaskStore
    rag_service: RAGService
    ingestion_service: IngestionService
    agent_workflow: AgenticRAGWorkflow
    evaluation_service: EvaluationService
    answer_optimizer: AnswerOptimizer
    langsmith_service: LangSmithService


@lru_cache(maxsize=1)
def get_container() -> AppContainer:
    settings = Settings.from_env()
    task_store = InMemoryTaskStore()

    # Infrastructure adapters
    openai_holder = OpenAIClientHolder(api_key=settings.openai_api_key)
    embedding_provider = OpenAIEmbeddingProvider(
        holder=openai_holder,
        model=settings.embedding_model,
        dimensions=settings.embedding_dimensions,
    )
    llm_provider = OpenAILLMProvider(
        holder=openai_holder,
        default_model=settings.default_llm_model,
    )
    vector_store = PgVectorStore(
        database_url=settings.database_url,
        database_name=settings.database_name,
        table_name=settings.table_name,
        index_name=settings.index_name,
        dimensions=settings.embedding_dimensions,
    )
    web_loader = LangChainWebLoader()

    # Services & workflows
    parser_registry = build_default_parser_registry(
        max_zip_entries=settings.max_zip_entries,
        max_zip_depth=settings.max_zip_depth,
    )
    ingestion_service = IngestionService(
        parser_registry=parser_registry,
        embedding_provider=embedding_provider,
        vector_store=vector_store,
        url_loader=web_loader,
    )
    rag_service = RAGService(
        vector_store=vector_store,
        embedding_provider=embedding_provider,
        llm_provider=llm_provider,
    )
    agent_workflow = AgenticRAGWorkflow(
        embedding_provider=embedding_provider,
        vector_store=vector_store,
        llm_provider=llm_provider,
    )

    # Evaluators (OCP: add new Evaluator instances here without editing EvaluationService)
    relevance_eval = RelevanceEvaluator(llm_provider)
    groundedness_eval = GroundednessEvaluator(llm_provider)
    retrieval_rel_eval = RetrievalRelevanceEvaluator(llm_provider)
    concision_eval = ConcisionEvaluator()
    correctness_eval = CorrectnessEvaluator(llm_provider)

    evaluation_service = EvaluationService(
        evaluators=[relevance_eval, groundedness_eval, retrieval_rel_eval, concision_eval],
        ground_truth_evaluators=[correctness_eval],
        rag_runner=agent_workflow.ask,
        evaluator_model=settings.evaluator_llm_model,
    )
    answer_optimizer = AnswerOptimizer(
        rag_runner=agent_workflow.ask,
        evaluation_service=evaluation_service,
        llm_provider=llm_provider,
        evaluator_model=settings.evaluator_llm_model,
    )
    langsmith_service = LangSmithService(
        correctness_evaluator=correctness_eval,
        relevance_evaluator=relevance_eval,
        groundedness_evaluator=groundedness_eval,
        retrieval_relevance_evaluator=retrieval_rel_eval,
        rag_runner=agent_workflow.ask,
    )

    return AppContainer(
        settings=settings,
        task_store=task_store,
        rag_service=rag_service,
        ingestion_service=ingestion_service,
        agent_workflow=agent_workflow,
        evaluation_service=evaluation_service,
        answer_optimizer=answer_optimizer,
        langsmith_service=langsmith_service,
    )


# FastAPI dependency helpers
def get_rag_service() -> RAGService:
    return get_container().rag_service


def get_ingestion_service() -> IngestionService:
    return get_container().ingestion_service


def get_agent_workflow() -> AgenticRAGWorkflow:
    return get_container().agent_workflow


def get_evaluation_service() -> EvaluationService:
    return get_container().evaluation_service


def get_answer_optimizer() -> AnswerOptimizer:
    return get_container().answer_optimizer


def get_langsmith_service() -> LangSmithService:
    return get_container().langsmith_service


def get_task_store() -> TaskStore:
    return get_container().task_store


def get_settings() -> Settings:
    return get_container().settings
