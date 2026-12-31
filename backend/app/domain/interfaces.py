from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Sequence, Set


@dataclass
class ParsedRecord:
    """Normalized text unit extracted from any input document source."""

    text: str
    metadata: Dict[str, Any] = field(default_factory=dict)


class EmbeddingProvider(ABC):
    """Contract for converting text into vector embeddings."""

    @property
    @abstractmethod
    def model_name(self) -> str:
        ...

    @property
    @abstractmethod
    def dimensions(self) -> int:
        ...

    @abstractmethod
    def embed(self, text: str) -> List[float]:
        ...


class LLMProvider(ABC):
    """Contract for text generation via an LLM."""

    @property
    @abstractmethod
    def default_model(self) -> str:
        ...

    @property
    @abstractmethod
    def is_ready(self) -> bool:
        ...

    @abstractmethod
    def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        model: Optional[str] = None,
        temperature: float = 0.2,
        max_tokens: Optional[int] = None,
    ) -> str:
        ...

    @abstractmethod
    def update_api_key(self, api_key: str) -> None:
        ...


class VectorStore(ABC):
    """Contract for storing, querying, and managing embedded document chunks."""

    @abstractmethod
    def health(self) -> Dict[str, Any]:
        ...

    @abstractmethod
    def ensure_search_index(self, dimensions: int) -> Dict[str, Any]:
        ...

    @abstractmethod
    def insert_documents(self, documents: Sequence[Dict[str, Any]]) -> int:
        ...

    @abstractmethod
    def count_documents(self) -> int:
        ...

    @abstractmethod
    def distinct_sources(self) -> List[str]:
        ...

    @abstractmethod
    def vector_search(
        self,
        query_embedding: List[float],
        limit: int = 5,
        num_candidates: int = 3072,
    ) -> List[Dict[str, Any]]:
        ...

    @abstractmethod
    def list_documents(self, skip: int = 0, limit: int = 20) -> Dict[str, Any]:
        ...

    @abstractmethod
    def clear_documents(self) -> Dict[str, Any]:
        ...

    @abstractmethod
    def update_connection_url(self, database_url: str) -> None:
        ...


class DocumentParser(ABC):
    """Strategy interface for extracting text records from a specific file format (OCP)."""

    extensions: Set[str] = set()

    @abstractmethod
    def parse(self, file_bytes: bytes, filename: str) -> List[ParsedRecord]:
        ...


class URLDocumentLoader(ABC):
    """Contract for loading and extracting text records from web URLs."""

    @abstractmethod
    def load(self, urls: Sequence[str]) -> List[ParsedRecord]:
        ...


class Evaluator(ABC):
    """Strategy interface for a single RAG answer quality metric (OCP, LSP)."""

    name: str

    @abstractmethod
    def evaluate(
        self,
        *,
        question: str,
        answer: str,
        context_documents: Sequence[Any],
        ground_truth: Optional[str] = None,
        model: str = "gpt-4o-mini",
    ) -> Dict[str, Any]:
        ...
