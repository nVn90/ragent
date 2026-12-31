import re
from pathlib import Path
from typing import Tuple

from app.domain.interfaces import LLMProvider, VectorStore

GREETING_PATTERNS = [
    r"^(hi|hello|hey|greetings|howdy|sup)[\s!.,?]*$",
    r"^(good\s+(morning|afternoon|evening|day))[\s!.,?]*$",
    r"^(how\s+are\s+you|who\s+are\s+you|what\s+is\s+your\s+name|what\s+can\s+you\s+do)[\s!.,?]*$",
    r"^(thanks?|thank\s+you|bye|goodbye|see\s+ya)[\s!.,?]*$",
    r"^(tell\s+me\s+a\s+joke|make\s+me\s+laugh)[\s!.,?]*$",
]

MATH_PATTERN = r"^what\s+is\s+([0-9\s\+\-\*\/\^\.\(\)]+)\??$"

DOC_REF_PATTERNS = [
    r"\b(document|pdf|file|files|sheet|sheets|spreadsheet|excel|docx|word|table|tables|database|db|sqlite|csv|txt)\b",
    r"\b(uploaded|ingested|attached|knowledge\s*base|stored|dataset)\b",
    r"\b(according\s+to|in\s+the\s+doc|in\s+the\s+file|in\s+section|clause|page|row|column|report|policy|manual|contract|handbook)\b",
]

RETRIEVAL_KEYWORDS = [
    "what", "how", "explain", "tell me", "describe", "compare",
    "why", "summarize", "who", "when", "where", "list", "show",
]


class QueryRouter:
    """Decides whether a query requires vector retrieval or direct generation (SRP, DIP)."""

    def __init__(self, llm_provider: LLMProvider, vector_store: VectorStore) -> None:
        self._llm = llm_provider
        self._store = vector_store

    def classify(self, question: str, model: str = "gpt-4o-mini") -> Tuple[bool, str]:
        q_clean = question.strip().lower()

        if any(re.search(pat, q_clean) for pat in GREETING_PATTERNS):
            return (
                False,
                "Conversational greeting or chit-chat. Direct generation pipeline is sufficient.",
            )

        if re.search(MATH_PATTERN, q_clean):
            return (
                False,
                "Pure mathematical calculation. Direct generation pipeline selected.",
            )

        if any(re.search(pat, q_clean) for pat in DOC_REF_PATTERNS):
            return (
                True,
                "Query contains explicit document, file, or data references. RAG retrieval required.",
            )

        # Fixed: inspects metadata.source via VectorStore.distinct_sources()
        for source_name in self._store.distinct_sources():
            stem = Path(source_name).stem.lower()
            if len(stem) >= 3 and stem in q_clean:
                return (
                    True,
                    f"Query references ingested source '{source_name}'. RAG retrieval required.",
                )

        if self._llm.is_ready:
            llm_decision = self._classify_with_llm(question, model=model)
            if llm_decision is not None:
                return llm_decision

        if any(keyword in q_clean for keyword in RETRIEVAL_KEYWORDS):
            return True, "Informational query matching retrieval intent keywords."
        return False, "General query not requiring external document retrieval."

    def _classify_with_llm(
        self, question: str, model: str
    ) -> Tuple[bool, str] | None:
        classification_prompt = f"""You are an intelligent query router for an Agentic RAG system. The system's knowledge base contains user-uploaded documents spanning any domain (such as PDFs, Word documents, Excel spreadsheets, SQLite databases, text files, technical manuals, contracts, research papers, reports, and policies).

Analyze the user's question and determine whether answering it requires searching and retrieving domain facts, document context, or external data from the knowledge base, OR if it can be directly answered using general conversational AI knowledge (e.g., casual chit-chat, common definitions, generic programming syntax, or creative writing).

User Question: "{question}"

Respond strictly in this exact format:
DECISION: [RETRIEVE or DIRECT]
REASON: [One concise sentence explaining why]
"""
        try:
            raw_response = self._llm.generate(
                prompt=classification_prompt,
                system_prompt="You are an accurate, domain-agnostic query classification router.",
                model=model,
                temperature=0.0,
                max_tokens=60,
            )
            lines = raw_response.strip().split("\n")
            decision_line = next((l for l in lines if "DECISION:" in l.upper()), "")
            reason_line = next(
                (l for l in lines if "REASON:" in l.upper()),
                "Query classified by LLM router.",
            )
            reason = (
                reason_line.replace("REASON:", "").strip()
                or "Evaluated by agentic router."
            )
            if "RETRIEVE" in decision_line.upper():
                return True, reason
            if "DIRECT" in decision_line.upper():
                return False, reason
        except Exception as exc:
            print(f"Agentic router LLM check fallback: {exc}")
        return None
