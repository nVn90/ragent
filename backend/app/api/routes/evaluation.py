from fastapi import APIRouter, Depends, HTTPException

from app.core.container import (
    get_answer_optimizer,
    get_evaluation_service,
    get_langsmith_service,
)
from app.evaluation.dataset import BENCHMARK_DATASET, BENCHMARK_DATASET_NAME
from app.evaluation.optimizer import AnswerOptimizer
from app.evaluation.service import EvaluationService
from app.infrastructure.langsmith_client import LangSmithService
from app.schemas.evaluation import (
    BenchmarkExperimentRequest,
    EvaluateQueryRequest,
    LangsmithConfigRequest,
    LangsmithExperimentRequest,
    LangsmithSyncRequest,
    OptimizeAnswerRequest,
)

router = APIRouter(prefix="/api/evaluate", tags=["Evaluation & LangSmith"])


@router.post("/query")
def evaluate_single_query(
    req: EvaluateQueryRequest,
    evaluation_service: EvaluationService = Depends(get_evaluation_service),
):
    """Evaluate a single Q&A interaction across all registered evaluators."""
    try:
        answer = req.answer or req.predicted_answer or ""
        docs = req.retrieved_documents or req.context_documents or []
        return evaluation_service.run_full_evaluation(
            question=req.question,
            answer=answer,
            retrieved_documents=docs,
            ground_truth=req.ground_truth,
            model=req.model or "gpt-4o-mini",
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/optimize")
def optimize_answer(
    req: OptimizeAnswerRequest,
    optimizer: AnswerOptimizer = Depends(get_answer_optimizer),
):
    """Evaluator-Optimizer loop refining answers using evaluation feedback."""
    try:
        return optimizer.optimize(
            question=req.question,
            limit=req.limit,
            ground_truth=req.ground_truth,
            model=req.model or "gpt-4o",
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/benchmark")
def run_benchmark(
    req: BenchmarkExperimentRequest,
    evaluation_service: EvaluationService = Depends(get_evaluation_service),
):
    """Run benchmark evaluation experiment across the test dataset."""
    try:
        return evaluation_service.run_benchmark(
            sample_size=req.sample_size,
            model=req.model or "gpt-4o",
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/dataset")
def get_benchmark_dataset():
    """Retrieve sample benchmark dataset questions and reference answers."""
    return {
        "dataset_name": BENCHMARK_DATASET_NAME,
        "total_count": len(BENCHMARK_DATASET),
        "items": BENCHMARK_DATASET,
    }


@router.get("/langsmith/status")
def langsmith_status(
    langsmith_service: LangSmithService = Depends(get_langsmith_service),
):
    """Get LangSmith SDK availability, API key presence, and connection status."""
    try:
        return langsmith_service.get_status()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/langsmith/config")
def langsmith_config(
    req: LangsmithConfigRequest,
    langsmith_service: LangSmithService = Depends(get_langsmith_service),
):
    """Dynamically set LangSmith API key, project, and tracing options."""
    try:
        tracing_flag = req.enable_tracing if req.enable_tracing is not None else req.tracing
        return langsmith_service.update_config(
            api_key=req.api_key,
            project=req.project,
            enable_tracing=tracing_flag,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/langsmith/sync")
def langsmith_sync_dataset(
    req: LangsmithSyncRequest,
    langsmith_service: LangSmithService = Depends(get_langsmith_service),
):
    """Sync benchmark dataset to LangSmith Cloud."""
    try:
        result = langsmith_service.sync_dataset(
            dataset_name=req.dataset_name or "RAG Chatbot Evaluation",
            api_key=req.api_key,
        )
        if not result.get("success"):
            raise HTTPException(
                status_code=400, detail=result.get("message") or result.get("error")
            )
        return result
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/langsmith/experiment")
def langsmith_run_experiment(
    req: LangsmithExperimentRequest,
    langsmith_service: LangSmithService = Depends(get_langsmith_service),
):
    """Run client.evaluate experiment on LangSmith Cloud with evaluators."""
    try:
        result = langsmith_service.run_experiment(
            dataset_name=req.dataset_name or "RAG Chatbot Evaluation",
            experiment_prefix=req.experiment_prefix or "rag-doc-relevance",
            api_key=req.api_key,
            limit=req.limit or 5,
        )
        if not result.get("success"):
            raise HTTPException(
                status_code=400, detail=result.get("message") or result.get("error")
            )
        return result
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
