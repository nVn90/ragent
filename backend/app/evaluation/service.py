import time
from typing import Any, Callable, Dict, List, Optional, Sequence

from app.domain.interfaces import Evaluator
from app.evaluation.dataset import BENCHMARK_DATASET, BENCHMARK_DATASET_NAME


class EvaluationService:
    """Runs registered Evaluator strategies across single queries or benchmark sets (OCP, DIP)."""

    def __init__(
        self,
        evaluators: Sequence[Evaluator],
        ground_truth_evaluators: Sequence[Evaluator],
        rag_runner: Callable[..., Dict[str, Any]],
        evaluator_model: str = "gpt-4o-mini",
    ) -> None:
        self._evaluators = list(evaluators)
        self._ground_truth_evaluators = list(ground_truth_evaluators)
        self._rag_runner = rag_runner
        self._evaluator_model = evaluator_model

    def run_full_evaluation(
        self,
        question: str,
        answer: str,
        retrieved_documents: Sequence[Any],
        ground_truth: Optional[str] = None,
        model: str = "gpt-4o-mini",
    ) -> Dict[str, Any]:
        start_eval = time.time()
        metrics: Dict[str, Dict[str, Any]] = {}

        for evaluator in self._evaluators:
            metrics[evaluator.name] = evaluator.evaluate(
                question=question,
                answer=answer,
                context_documents=retrieved_documents,
                ground_truth=ground_truth,
                model=model,
            )

        if ground_truth:
            for evaluator in self._ground_truth_evaluators:
                metrics[evaluator.name] = evaluator.evaluate(
                    question=question,
                    answer=answer,
                    context_documents=retrieved_documents,
                    ground_truth=ground_truth,
                    model=model,
                )

        scores = [m["score"] for m in metrics.values()]
        passed_count = sum(1 for m in metrics.values() if m["passed"])
        overall_score = round(sum(scores) / max(len(scores), 1), 3)
        is_high_quality = (
            overall_score >= 0.75
            and metrics.get("groundedness", {}).get("passed", True)
            and metrics.get("relevance", {}).get("passed", True)
        )

        return {
            "question": question,
            "answer": answer,
            "ground_truth": ground_truth,
            "context_count": len(retrieved_documents),
            "overall_score": overall_score,
            "passed_count": passed_count,
            "total_evaluators": len(metrics),
            "is_high_quality": is_high_quality,
            "eval_latency_seconds": round(time.time() - start_eval, 3),
            "metrics": metrics,
        }

    def run_benchmark(
        self,
        sample_size: int = 5,
        model: str = "gpt-4o",
    ) -> Dict[str, Any]:
        dataset_subset = BENCHMARK_DATASET[:sample_size]
        results: List[Dict[str, Any]] = []

        passes = {"correctness": 0, "relevance": 0, "groundedness": 0, "concision": 0}
        total_score_sum = 0.0
        start_exp = time.time()

        for item in dataset_subset:
            question = item["question"]
            ref = item["reference_answer"]

            rag_res = self._rag_runner(question=question, limit=3, model=model)
            answer = rag_res["answer"]
            docs = rag_res.get("retrieved_context", [])

            report = self.run_full_evaluation(
                question=question,
                answer=answer,
                retrieved_documents=docs,
                ground_truth=ref,
                model=self._evaluator_model,
            )

            metrics = report["metrics"]
            for key in passes:
                if metrics.get(key, {}).get("passed"):
                    passes[key] += 1
            total_score_sum += report["overall_score"]

            results.append(
                {
                    "question": question,
                    "answer": answer,
                    "reference_answer": ref,
                    "overall_score": report["overall_score"],
                    "correctness": metrics.get("correctness", {}).get("passed"),
                    "relevance": metrics.get("relevance", {}).get("passed"),
                    "groundedness": metrics.get("groundedness", {}).get("passed"),
                    "concision": metrics.get("concision", {}).get("passed"),
                    "retrieval_relevance": metrics.get("retrieval_relevance", {}).get("passed"),
                }
            )

        total_tested = max(len(dataset_subset), 1)
        return {
            "dataset_name": BENCHMARK_DATASET_NAME,
            "total_test_cases": len(dataset_subset),
            "average_overall_score": round((total_score_sum / total_tested) * 100, 1),
            "rates": {
                f"{key}_rate": round((count / total_tested) * 100, 1)
                for key, count in passes.items()
            },
            "model_tested": model,
            "duration_seconds": round(time.time() - start_exp, 3),
            "items": results,
        }
