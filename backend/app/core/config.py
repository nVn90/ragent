import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import List
from urllib.parse import urlparse

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent


def _load_env_files() -> None:
    """Load the nearest .env file once at startup."""
    candidates = [
        BACKEND_DIR / ".env",
        BACKEND_DIR.parent / ".env",
        BACKEND_DIR.parent.parent / ".env",
    ]
    for env_path in candidates:
        if env_path.exists():
            load_dotenv(dotenv_path=env_path)
            break
    else:
        load_dotenv()

    # Synchronize LangSmith / LangChain environment variables
    if os.getenv("LANGSMITH_API_KEY") and not os.getenv("LANGCHAIN_API_KEY"):
        os.environ["LANGCHAIN_API_KEY"] = os.getenv("LANGSMITH_API_KEY", "")
    if not os.getenv("LANGCHAIN_PROJECT"):
        os.environ["LANGCHAIN_PROJECT"] = "rag-evaluation"


def _parse_cors_origins() -> List[str]:
    raw = os.getenv(
        "CORS_ORIGINS",
        "https://ragent.scorpionshadow.io,http://localhost:5173,http://127.0.0.1:5173",
    )
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


def _extract_db_name(database_url: str, fallback: str) -> str:
    if not database_url:
        return fallback
    parsed = urlparse(database_url)
    path = parsed.path.lstrip("/")
    return path or fallback


@dataclass
class Settings:
    """Centralized, single-source-of-truth runtime configuration."""

    database_url: str = ""
    database_name: str = "rag"
    table_name: str = "rag_documents"
    index_name: str = "rag_documents_embedding_hnsw_idx"
    openai_api_key: str = ""
    embedding_model: str = "text-embedding-3-large"
    default_llm_model: str = "gpt-4o"
    evaluator_llm_model: str = "gpt-4o-mini"
    embedding_dimensions: int = 3072
    langsmith_project: str = "rag-evaluation"
    cors_origins: List[str] = field(default_factory=_parse_cors_origins)
    sample_pdf_name: str = "mongo.pdf"
    static_dir: str = ""
    max_upload_bytes: int = 50 * 1024 * 1024  # 50 MB
    max_zip_entries: int = 200
    max_zip_depth: int = 3

    @classmethod
    def from_env(cls) -> "Settings":
        _load_env_files()
        database_url = os.getenv("DATABASE_URL", "")
        default_db = os.getenv("POSTGRES_DB", os.getenv("DATABASE_NAME", "rag"))
        return cls(
            database_url=database_url,
            database_name=_extract_db_name(database_url, default_db),
            table_name=os.getenv("TABLE_NAME", "rag_documents"),
            index_name=os.getenv("INDEX_NAME", "rag_documents_embedding_hnsw_idx"),
            openai_api_key=os.getenv("OPENAI_API_KEY", ""),
            embedding_model=os.getenv("EMBEDDING_MODEL", "text-embedding-3-large"),
            default_llm_model=os.getenv("DEFAULT_LLM_MODEL", "gpt-4o"),
            evaluator_llm_model=os.getenv("EVALUATOR_LLM_MODEL", "gpt-4o-mini"),
            embedding_dimensions=int(os.getenv("EMBEDDING_DIMENSIONS", "3072")),
            langsmith_project=os.getenv("LANGCHAIN_PROJECT", "rag-evaluation"),
            cors_origins=_parse_cors_origins(),
            static_dir=os.getenv("STATIC_DIR", ""),
            max_upload_bytes=int(os.getenv("MAX_UPLOAD_BYTES", str(50 * 1024 * 1024))),
        )

    def resolve_sample_pdf_path(self) -> Path:
        """Locate the sample PDF within the repository."""
        candidates = [
            BACKEND_DIR / self.sample_pdf_name,
            BACKEND_DIR.parent / self.sample_pdf_name,
            BACKEND_DIR.parent.parent / self.sample_pdf_name,
        ]
        for path in candidates:
            if path.exists():
                return path
        return candidates[0]

    def resolve_static_dir(self) -> Path | None:
        """Locate the built frontend dist directory if present."""
        candidates = []
        if self.static_dir:
            candidates.append(Path(self.static_dir))
        candidates.extend(
            [
                BACKEND_DIR / "static",
                BACKEND_DIR.parent / "frontend" / "dist",
            ]
        )
        for path in candidates:
            if path.is_dir() and (path / "index.html").is_file():
                return path.resolve()
        return None
