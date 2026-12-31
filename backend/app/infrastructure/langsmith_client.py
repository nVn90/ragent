import os
from typing import Any, Callable, Dict, List, Optional

from app.evaluation.dataset import BENCHMARK_DATASET
from app.evaluation.evaluators import (
    CorrectnessEvaluator,
    GroundednessEvaluator,
    RelevanceEvaluator,
    RetrievalRelevanceEvaluator,
)


class LangSmithService:
    """Encapsulates LangSmith Cloud status, config, dataset sync, and experiments."""

    def __init__(
        self,
        *,
        correctness_evaluator: CorrectnessEvaluator,
        relevance_evaluator: RelevanceEvaluator,
        groundedness_evaluator: GroundednessEvaluator,
        retrieval_relevance_evaluator: RetrievalRelevanceEvaluator,
        rag_runner: Callable[..., Dict[str, Any]],
    ) -> None:
        self._correctness = correctness_evaluator
        self._relevance = relevance_evaluator
        self._groundedness = groundedness_evaluator
        self._retrieval_relevance = retrieval_relevance_evaluator
        self._rag_runner = rag_runner

    def _resolve_api_key(self, api_key: Optional[str] = None) -> str:
        return (
            api_key
            or os.getenv("LANGSMITH_API_KEY")
            or os.getenv("LANGCHAIN_API_KEY")
            or ""
        ).strip()

    def get_status(self) -> Dict[str, Any]:
        api_key = self._resolve_api_key()
        project = os.getenv("LANGCHAIN_PROJECT", "rag-evaluation")
        tracing = os.getenv("LANGCHAIN_TRACING_V2", "false").lower() == "true"

        has_sdk = False
        try:
            import langsmith  # noqa: F401
            has_sdk = True
        except ImportError:
            pass

        connected = False
        error_msg = None
        if has_sdk and len(api_key) > 5:
            try:
                from langsmith import Client
                client = Client(api_key=api_key)
                list(client.list_datasets(limit=1))
                connected = True
            except Exception as exc:
                error_msg = str(exc)

        return {
            "sdk_installed": has_sdk,
            "configured": len(api_key) > 5,
            "connected": connected,
            "project": project,
            "tracing_enabled": tracing,
            "error": error_msg,
        }

    def update_config(
        self,
        api_key: Optional[str] = None,
        project: Optional[str] = None,
        enable_tracing: Optional[bool] = None,
    ) -> Dict[str, Any]:
        if api_key is not None:
            cleaned = api_key.strip()
            os.environ["LANGSMITH_API_KEY"] = cleaned
            os.environ["LANGCHAIN_API_KEY"] = cleaned
        if project is not None:
            os.environ["LANGCHAIN_PROJECT"] = project.strip()
        if enable_tracing is not None:
            os.environ["LANGCHAIN_TRACING_V2"] = "true" if enable_tracing else "false"
        return self.get_status()

    def sync_dataset(
        self,
        dataset_name: str = "RAG Chatbot Evaluation",
        api_key: Optional[str] = None,
    ) -> Dict[str, Any]:
        key = self._resolve_api_key(api_key)
        if not key:
            return {
                "success": False,
                "message": "LangSmith API Key is missing. Provide an API key or set LANGSMITH_API_KEY in environment.",
            }

        try:
            from langsmith import Client
            client = Client(api_key=key)

            existing = list(client.list_datasets(dataset_name=dataset_name))
            if existing:
                dataset = existing[0]
                action = "existing_found"
            else:
                dataset = client.create_dataset(
                    dataset_name=dataset_name,
                    description="RAG Chatbot Evaluation benchmark dataset",
                )
                action = "dataset_created"

            examples = [
                {
                    "inputs": {"question": item["question"]},
                    "outputs": {"answer": item["reference_answer"]},
                }
                for item in BENCHMARK_DATASET
            ]
            client.create_examples(dataset_id=dataset.id, examples=examples)

            return {
                "success": True,
                "action": action,
                "dataset_id": str(dataset.id),
                "dataset_name": dataset_name,
                "examples_uploaded": len(examples),
                "langsmith_url": f"https://smith.langchain.com/datasets/{dataset.id}",
                "message": f"Successfully synced {len(examples)} benchmark questions to LangSmith dataset '{dataset_name}'",
            }
        except Exception as exc:
            return {
                "success": False,
                "error": str(exc),
                "message": f"Failed to sync to LangSmith: {exc}",
            }

    def run_experiment(
        self,
        dataset_name: str = "RAG Chatbot Evaluation",
        experiment_prefix: str = "rag-doc-relevance",
        api_key: Optional[str] = None,
        limit: int = 5,
    ) -> Dict[str, Any]:
        key = self._resolve_api_key(api_key)
        if not key:
            return {
                "success": False,
                "message": "LangSmith API Key is required to run cloud evaluation experiments.",
            }

        try:
            from langsmith import Client
            client = Client(api_key=key)

            existing = list(client.list_datasets(dataset_name=dataset_name))
            if not existing:
                sync_res = self.sync_dataset(dataset_name=dataset_name, api_key=key)
                if not sync_res.get("success"):
                    return sync_res

            def target(inputs: Dict[str, Any]) -> Dict[str, Any]:
                question = inputs.get("question", "")
                ans_res = self._rag_runner(
                    question=question, limit=limit, model="gpt-4o"
                )
                return {
                    "answer": ans_res.get("answer", ""),
                    "documents": ans_res.get("retrieved_context", []),
                }

            def correctness_eval(run, example):
                res = self._correctness.evaluate(
                    question=example.inputs.get("question", ""),
                    answer=run.outputs.get("answer", ""),
                    context_documents=[],
                    ground_truth=example.outputs.get("answer", ""),
                )
                return {"key": "correctness", "score": res["score"], "reasoning": res["explanation"]}

            def relevance_eval(run, example):
                res = self._relevance.evaluate(
                    question=example.inputs.get("question", ""),
                    answer=run.outputs.get("answer", ""),
                    context_documents=[],
                )
                return {"key": "relevance", "score": res["score"], "reasoning": res["explanation"]}

            def groundedness_eval(run, example):
                res = self._groundedness.evaluate(
                    question="",
                    answer=run.outputs.get("answer", ""),
                    context_documents=run.outputs.get("documents", []),
                )
                return {"key": "groundedness", "score": res["score"], "reasoning": res["explanation"]}

            def retrieval_relevance_eval(run, example):
                res = self._retrieval_relevance.evaluate(
                    question=example.inputs.get("question", ""),
                    answer="",
                    context_documents=run.outputs.get("documents", []),
                )
                return {"key": "retrieval_relevance", "score": res["score"], "reasoning": res["explanation"]}

            experiment_results = client.evaluate(
                target,
                data=dataset_name,
                evaluators=[
                    correctness_eval,
                    relevance_eval,
                    groundedness_eval,
                    retrieval_relevance_eval,
                ],
                experiment_prefix=experiment_prefix,
                max_concurrency=2,
                metadata={"project": "rag_webapp"},
            )

            exp_name = getattr(experiment_results, "experiment_name", experiment_prefix)
            return {
                "success": True,
                "experiment_name": exp_name,
                "dataset_name": dataset_name,
                "langsmith_url": "https://smith.langchain.com",
                "message": f"LangSmith experiment '{exp_name}' successfully launched and tracked in LangSmith Cloud!",
            }
        except Exception as exc:
            return {
                "success": False,
                "error": str(exc),
                "message": f"Failed running LangSmith evaluation: {exc}",
            }
