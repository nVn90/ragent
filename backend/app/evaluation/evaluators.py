import json
import re
from typing import Any, Dict, Optional, Sequence

from app.domain.interfaces import Evaluator, LLMProvider


def _parse_json_response(raw_response: str) -> Dict[str, Any]:
    cleaned = re.sub(r"^```json\s*", "", raw_response.strip())
    cleaned = re.sub(r"```$", "", cleaned.strip())
    return json.loads(cleaned)


def _format_docs(context_documents: Sequence[Any], numbered: bool = False) -> str:
    parts = []
    for idx, doc in enumerate(context_documents):
        text = doc.get("text", doc.get("content", "")) if isinstance(doc, dict) else str(doc)
        parts.append(f"[{idx + 1}] {text}" if numbered else text)
    return "\n\n".join(parts)


class RelevanceEvaluator(Evaluator):
    name = "relevance"

    def __init__(self, llm_provider: LLMProvider) -> None:
        self._llm = llm_provider

    def evaluate(
        self,
        *,
        question: str,
        answer: str,
        context_documents: Sequence[Any],
        ground_truth: Optional[str] = None,
        model: str = "gpt-4o-mini",
    ) -> Dict[str, Any]:
        prompt = f"""You are a teacher grading a student's answer for relevance and helpfulness.

CRITERIA:
(1) Ensure the STUDENT ANSWER is concise and directly addresses the QUESTION.
(2) Ensure the STUDENT ANSWER helps to answer the QUESTION without dodging or introducing irrelevant tangents.

QUESTION:
{question}

STUDENT ANSWER:
{answer}

Respond in valid JSON format:
{{
  "relevant": true or false,
  "score": float between 0.0 and 1.0,
  "explanation": "concise reasoning for relevance grade"
}}
"""
        try:
            raw = self._llm.generate(
                prompt=prompt,
                system_prompt="You are a strict evaluator assessing question-answer relevance. Return JSON only.",
                model=model,
                temperature=0.0,
            )
            res = _parse_json_response(raw)
            return {
                "name": self.name,
                "passed": bool(res.get("relevant", False)),
                "score": float(res.get("score", 1.0 if res.get("relevant") else 0.0)),
                "explanation": res.get("explanation", "Evaluated question-answering helpfulness."),
            }
        except Exception as exc:
            return {
                "name": self.name,
                "passed": False,
                "score": 0.0,
                "error": str(exc),
                "explanation": f"Relevance evaluation failed: {exc}",
            }


class GroundednessEvaluator(Evaluator):
    name = "groundedness"

    def __init__(self, llm_provider: LLMProvider) -> None:
        self._llm = llm_provider

    def evaluate(
        self,
        *,
        question: str,
        answer: str,
        context_documents: Sequence[Any],
        ground_truth: Optional[str] = None,
        model: str = "gpt-4o-mini",
    ) -> Dict[str, Any]:
        if not context_documents:
            return {
                "name": self.name,
                "passed": True,
                "score": 1.0,
                "explanation": "No external context supplied; direct LLM generation route evaluated.",
            }

        docs_string = _format_docs(context_documents)
        if not docs_string.strip():
            return {
                "name": self.name,
                "passed": True,
                "score": 1.0,
                "explanation": "Empty context supplied; evaluated as unconstrained direct response.",
            }

        prompt = f"""You are an AI safety and hallucination auditor grading answer groundedness.
Evaluate whether the student's answer is supported by the supplied FACTS.

CRITERIA:
(1) Ensure the STUDENT ANSWER is grounded in the provided FACTS.
(2) Ensure the STUDENT ANSWER does not contain "hallucinated" claims outside the scope of the FACTS.

FACTS:
{docs_string[:4000]}

STUDENT ANSWER:
{answer}

Respond in valid JSON format:
{{
  "grounded": true or false,
  "score": float between 0.0 and 1.0,
  "hallucination_detected": true or false,
  "explanation": "concise reasoning for groundedness grade"
}}
"""
        try:
            raw = self._llm.generate(
                prompt=prompt,
                system_prompt="You are a hallucination detection judge. Return JSON only.",
                model=model,
                temperature=0.0,
            )
            res = _parse_json_response(raw)
            return {
                "name": self.name,
                "passed": bool(res.get("grounded", False)),
                "score": float(res.get("score", 1.0 if res.get("grounded") else 0.0)),
                "hallucination_detected": bool(res.get("hallucination_detected", False)),
                "explanation": res.get("explanation", "Groundedness audited against retrieved documents."),
            }
        except Exception as exc:
            return {
                "name": self.name,
                "passed": False,
                "score": 0.0,
                "hallucination_detected": False,
                "error": str(exc),
                "explanation": f"Groundedness evaluation failed: {exc}",
            }


class RetrievalRelevanceEvaluator(Evaluator):
    name = "retrieval_relevance"

    def __init__(self, llm_provider: LLMProvider) -> None:
        self._llm = llm_provider

    def evaluate(
        self,
        *,
        question: str,
        answer: str,
        context_documents: Sequence[Any],
        ground_truth: Optional[str] = None,
        model: str = "gpt-4o-mini",
    ) -> Dict[str, Any]:
        if not context_documents:
            return {
                "name": self.name,
                "passed": True,
                "score": 1.0,
                "explanation": "No retrieval was triggered by the agentic router (direct generation).",
            }

        docs_string = _format_docs(context_documents, numbered=True)
        prompt = f"""You are a teacher grading a document retrieval system.
Grade the relevance of the retrieved documents to the question.

CRITERIA:
(1) Determine whether the retrieved documents contain information that directly helps answer the QUESTION.
(2) Consider semantic relevance, not just keyword matches.
(3) Documents do not need to contain the complete answer, but must provide useful context related to the query.

QUESTION:
{question}

RETRIEVED DOCUMENTS:
{docs_string[:4000]}

Respond in valid JSON format:
{{
  "relevant": true or false,
  "score": float between 0.0 and 1.0,
  "explanation": "concise explanation of retrieval relevance"
}}
"""
        try:
            raw = self._llm.generate(
                prompt=prompt,
                system_prompt="You are a retrieval relevance evaluator. Return JSON only.",
                model=model,
                temperature=0.0,
            )
            res = _parse_json_response(raw)
            return {
                "name": self.name,
                "passed": bool(res.get("relevant", False)),
                "score": float(res.get("score", 1.0 if res.get("relevant") else 0.0)),
                "explanation": res.get("explanation", "Evaluated relevance of retrieved pgvector chunks."),
            }
        except Exception as exc:
            return {
                "name": self.name,
                "passed": False,
                "score": 0.0,
                "error": str(exc),
                "explanation": f"Retrieval relevance evaluation failed: {exc}",
            }


class ConcisionEvaluator(Evaluator):
    name = "concision"

    def evaluate(
        self,
        *,
        question: str,
        answer: str,
        context_documents: Sequence[Any],
        ground_truth: Optional[str] = None,
        model: str = "gpt-4o-mini",
    ) -> Dict[str, Any]:
        word_count = len(answer.split())
        char_len = len(answer)

        if ground_truth:
            ref_len = len(ground_truth)
            is_concise = char_len <= (2.2 * ref_len)
            ratio = round(char_len / max(ref_len, 1), 2)
            score = 1.0 if is_concise else max(0.2, round(1.0 - (ratio - 2.0) * 0.3, 2))
            return {
                "name": self.name,
                "passed": is_concise,
                "score": min(1.0, max(0.0, score)),
                "word_count": word_count,
                "length_ratio": ratio,
                "explanation": f"Output length is {char_len} chars (ratio {ratio}x vs reference {ref_len} chars).",
            }

        is_concise = 10 <= word_count <= 250
        score = 1.0 if (20 <= word_count <= 180) else 0.75 if is_concise else 0.4
        return {
            "name": self.name,
            "passed": is_concise,
            "score": score,
            "word_count": word_count,
            "explanation": f"Response contains {word_count} words ({char_len} chars), adhering to concise delivery.",
        }


class CorrectnessEvaluator(Evaluator):
    name = "correctness"

    def __init__(self, llm_provider: LLMProvider) -> None:
        self._llm = llm_provider

    def evaluate(
        self,
        *,
        question: str,
        answer: str,
        context_documents: Sequence[Any],
        ground_truth: Optional[str] = None,
        model: str = "gpt-4o-mini",
    ) -> Dict[str, Any]:
        if not ground_truth:
            raise ValueError("CorrectnessEvaluator requires a ground_truth string.")

        prompt = f"""You are an expert professor specialized in grading students' answers.
Evaluate the student's predicted answer based ONLY on its factual accuracy relative to the ground truth answer.

CRITERIA:
(1) Grade based ONLY on factual accuracy relative to the ground truth.
(2) Ensure the student answer does not contain conflicting or contradicted statements.
(3) It is acceptable if the student answer contains additional accurate details.

QUESTION:
{question}

GROUND TRUTH ANSWER:
{ground_truth}

STUDENT PREDICTED ANSWER:
{answer}

Respond in valid JSON format:
{{
  "correct": true or false,
  "score": float between 0.0 and 1.0,
  "explanation": "concise reasoning for the evaluation grade"
}}
"""
        try:
            raw = self._llm.generate(
                prompt=prompt,
                system_prompt="You are a strict, objective grading evaluator. Return JSON only.",
                model=model,
                temperature=0.0,
            )
            res = _parse_json_response(raw)
            return {
                "name": self.name,
                "passed": bool(res.get("correct", False)),
                "score": float(res.get("score", 1.0 if res.get("correct") else 0.0)),
                "explanation": res.get("explanation", "Graded against reference ground truth."),
            }
        except Exception as exc:
            ref_words = set(ground_truth.lower().split())
            pred_words = set(answer.lower().split())
            overlap = len(ref_words.intersection(pred_words)) / max(len(ref_words), 1)
            return {
                "name": self.name,
                "passed": overlap > 0.35,
                "score": round(min(1.0, overlap * 1.5), 2),
                "fallback": True,
                "explanation": f"Fallback lexical overlap ({round(overlap * 100, 1)}%). LLM error: {exc}",
            }
