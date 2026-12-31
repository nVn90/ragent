import time
from typing import Any, Callable, Dict, List, Optional

from app.domain.interfaces import LLMProvider
from app.evaluation.service import EvaluationService


class AnswerOptimizer:
    """Evaluator-Optimizer loop refining answers using structured critique feedback (SRP, DIP)."""

    def __init__(
        self,
        rag_runner: Callable[..., Dict[str, Any]],
        evaluation_service: EvaluationService,
        llm_provider: LLMProvider,
        evaluator_model: str = "gpt-4o-mini",
    ) -> None:
        self._rag_runner = rag_runner
        self._evaluator = evaluation_service
        self._llm = llm_provider
        self._evaluator_model = evaluator_model

    def optimize(
        self,
        question: str,
        limit: int = 5,
        ground_truth: Optional[str] = None,
        model: str = "gpt-4o",
    ) -> Dict[str, Any]:
        start_time = time.time()

        initial_res = self._rag_runner(question=question, limit=limit, model=model)
        initial_answer = initial_res["answer"]
        retrieved_docs = initial_res.get("retrieved_context", [])

        initial_eval = self._evaluator.run_full_evaluation(
            question=question,
            answer=initial_answer,
            retrieved_documents=retrieved_docs,
            ground_truth=ground_truth,
            model=self._evaluator_model,
        )

        refinement_reasons = self._collect_deficiencies(initial_eval, ground_truth)
        if not refinement_reasons and initial_eval["overall_score"] >= 0.85:
            return {
                "question": question,
                "final_answer": initial_answer,
                "is_refined": False,
                "refinement_attempts": 0,
                "best_score": initial_eval["overall_score"],
                "evaluation": initial_eval,
                "retrieved_context": retrieved_docs,
                "latency_seconds": round(time.time() - start_time, 3),
            }

        context_str = "\n\n".join(doc.get("text", "") for doc in retrieved_docs)
        critique_str = "\n- ".join(
            refinement_reasons or ["Improve precision, factual grounding, and conciseness."]
        )
        optimizer_prompt = f"""You are an advanced AI Answer Optimizer. Your goal is to generate the BEST, MOST PRECISE and FACTUALLY ACCURATE answer.

QUESTION:
{question}

RETRIEVED FACTS:
{context_str if context_str.strip() else 'No external documents (general knowledge query).'}

INITIAL DRAFT ANSWER:
{initial_answer}

EVALUATION FEEDBACK & DEFICIENCIES TO FIX:
- {critique_str}

OPTIMIZATION INSTRUCTIONS:
1. Fix all stated evaluation deficiencies.
2. Ensure strict factual grounding: cite or quote key facts accurately, avoiding any hallucination.
3. Be concise, direct, and authoritative (2 to 4 clear sentences).
4. Provide only the finalized best answer without meta-commentary.

BEST & PRECISE ANSWER:
"""
        refined_answer = self._llm.generate(
            prompt=optimizer_prompt,
            system_prompt="You are an expert AI response optimizer producing precise, high-scoring answers.",
            model=model,
            temperature=0.1,
        )

        final_eval = self._evaluator.run_full_evaluation(
            question=question,
            answer=refined_answer,
            retrieved_documents=retrieved_docs,
            ground_truth=ground_truth,
            model=self._evaluator_model,
        )

        return {
            "question": question,
            "initial_answer": initial_answer,
            "final_answer": refined_answer,
            "is_refined": True,
            "refinement_reasons": refinement_reasons,
            "score_improvement": round(
                final_eval["overall_score"] - initial_eval["overall_score"], 3
            ),
            "initial_score": initial_eval["overall_score"],
            "final_score": final_eval["overall_score"],
            "initial_evaluation": initial_eval,
            "final_evaluation": final_eval,
            "retrieved_context": retrieved_docs,
            "latency_seconds": round(time.time() - start_time, 3),
        }

    @staticmethod
    def _collect_deficiencies(
        evaluation: Dict[str, Any], ground_truth: Optional[str]
    ) -> List[str]:
        metrics = evaluation["metrics"]
        reasons: List[str] = []
        if not metrics["groundedness"]["passed"]:
            reasons.append(f"Groundedness failure: {metrics['groundedness']['explanation']}")
        if not metrics["relevance"]["passed"]:
            reasons.append(f"Relevance deficit: {metrics['relevance']['explanation']}")
        if not metrics["concision"]["passed"]:
            reasons.append("Answer is overly verbose or exceeds expected length.")
        if ground_truth and "correctness" in metrics and not metrics["correctness"]["passed"]:
            reasons.append(f"Correctness discrepancy: {metrics['correctness']['explanation']}")
        return reasons
