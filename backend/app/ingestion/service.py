import os
import time
from pathlib import Path
from typing import Any, Dict, List, Sequence, Tuple

from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.domain.interfaces import (
    EmbeddingProvider,
    ParsedRecord,
    URLDocumentLoader,
    VectorStore,
)
from app.ingestion.registry import ParserRegistry

IGNORED_DIRS = {
    ".git",
    ".venv",
    "node_modules",
    "__pycache__",
    ".idea",
    ".vscode",
    "dist",
    "build",
}


class IngestionService:
    """Orchestrates document parsing, chunking, embedding, and vector storage (SRP, DIP)."""

    def __init__(
        self,
        parser_registry: ParserRegistry,
        embedding_provider: EmbeddingProvider,
        vector_store: VectorStore,
        url_loader: URLDocumentLoader,
    ) -> None:
        self._registry = parser_registry
        self._embeddings = embedding_provider
        self._store = vector_store
        self._url_loader = url_loader

    def _chunk_embed_and_store(
        self,
        records: Sequence[ParsedRecord],
        chunk_size: int,
        chunk_overlap: int,
    ) -> Tuple[int, int]:
        splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
        )

        docs_to_insert: List[Dict[str, Any]] = []
        chunk_counter = 0
        for rec in records:
            for chunk in splitter.split_text(rec.text):
                if not chunk.strip():
                    continue
                embedding = self._embeddings.embed(chunk)
                docs_to_insert.append(
                    {
                        "text": chunk,
                        "metadata": {**rec.metadata, "chunk_id": chunk_counter},
                        "embedding": embedding,
                        "created_at": time.time(),
                    }
                )
                chunk_counter += 1

        inserted_count = self._store.insert_documents(docs_to_insert)
        return chunk_counter, inserted_count

    def ingest_file_bytes(
        self,
        file_bytes: bytes,
        filename: str,
        chunk_size: int = 400,
        chunk_overlap: int = 20,
    ) -> Dict[str, Any]:
        ext = os.path.splitext(filename)[1].lower() or "unknown"
        records = self._registry.parse(file_bytes, filename)
        if not records:
            return {
                "source": filename,
                "type": ext,
                "extracted_sections": 0,
                "chunks_count": 0,
                "inserted_count": 0,
                "total_documents_in_db": self._store.count_documents(),
                "message": f"No extractable text found in {filename}.",
            }

        chunks_count, inserted_count = self._chunk_embed_and_store(
            records, chunk_size=chunk_size, chunk_overlap=chunk_overlap
        )
        return {
            "source": filename,
            "type": ext,
            "extracted_sections": len(records),
            "chunks_count": chunks_count,
            "inserted_count": inserted_count,
            "total_documents_in_db": self._store.count_documents(),
        }

    def ingest_file_path(
        self,
        file_path: str,
        chunk_size: int = 400,
        chunk_overlap: int = 20,
    ) -> Dict[str, Any]:
        path = Path(file_path)
        if not path.exists() or not path.is_file():
            raise FileNotFoundError(f"File '{file_path}' not found.")
        return self.ingest_file_bytes(
            file_bytes=path.read_bytes(),
            filename=path.name,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
        )

    def ingest_batch_files(
        self,
        files: Sequence[Tuple[bytes, str]],
        chunk_size: int = 400,
        chunk_overlap: int = 20,
    ) -> Dict[str, Any]:
        total_chunks = 0
        total_inserted = 0
        results_by_file: List[Dict[str, Any]] = []
        by_type: Dict[str, int] = {}

        for file_bytes, filename in files:
            res = self.ingest_file_bytes(
                file_bytes=file_bytes,
                filename=filename,
                chunk_size=chunk_size,
                chunk_overlap=chunk_overlap,
            )
            total_chunks += res.get("chunks_count", 0)
            total_inserted += res.get("inserted_count", 0)
            ext = os.path.splitext(filename)[1].lower() or "other"
            by_type[ext] = by_type.get(ext, 0) + 1
            results_by_file.append(
                {
                    "filename": filename,
                    "chunks": res.get("chunks_count", 0),
                    "type": ext,
                }
            )

        return {
            "batch_size": len(files),
            "files_by_type": by_type,
            "total_chunks": total_chunks,
            "inserted_count": total_inserted,
            "files": results_by_file,
            "total_documents_in_db": self._store.count_documents(),
        }

    def ingest_directory_path(
        self,
        dir_path: str,
        chunk_size: int = 400,
        chunk_overlap: int = 20,
    ) -> Dict[str, Any]:
        path = Path(dir_path)
        if not path.exists() or not path.is_dir():
            raise FileNotFoundError(
                f"Directory '{dir_path}' does not exist or is not a directory."
            )

        supported_exts = self._registry.supported_extensions
        discovered_files: List[str] = []
        for root, dirs, files in os.walk(str(path)):
            dirs[:] = [d for d in dirs if d not in IGNORED_DIRS]
            for filename in files:
                if os.path.splitext(filename)[1].lower() in supported_exts:
                    discovered_files.append(os.path.join(root, filename))

        if not discovered_files:
            return {
                "directory": str(path),
                "files_found": 0,
                "files_ingested": 0,
                "inserted_count": 0,
                "total_documents_in_db": self._store.count_documents(),
                "message": "No supported document files found in directory.",
            }

        files_data: List[Tuple[bytes, str]] = []
        for file_path in discovered_files:
            try:
                content = Path(file_path).read_bytes()
                rel_name = os.path.relpath(file_path, str(path))
                files_data.append((content, rel_name))
            except OSError as exc:
                print(f"Error reading file {file_path}: {exc}")

        batch_result = self.ingest_batch_files(
            files=files_data,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
        )
        return {
            "directory": str(path),
            "files_found": len(discovered_files),
            "files_ingested": len(files_data),
            **batch_result,
        }

    def ingest_urls(
        self,
        urls: Sequence[str],
        chunk_size: int = 400,
        chunk_overlap: int = 20,
    ) -> Dict[str, Any]:
        records = self._url_loader.load(urls)
        if not records:
            return {
                "source": "URLs",
                "urls_count": len(urls),
                "extracted_sections": 0,
                "chunks_count": 0,
                "inserted_count": 0,
                "total_documents_in_db": self._store.count_documents(),
                "message": "No extractable text found in provided URLs.",
            }

        chunks_count, inserted_count = self._chunk_embed_and_store(
            records, chunk_size=chunk_size, chunk_overlap=chunk_overlap
        )
        return {
            "source": "URLs",
            "urls_count": len(urls),
            "extracted_sections": len(records),
            "chunks_count": chunks_count,
            "inserted_count": inserted_count,
            "total_documents_in_db": self._store.count_documents(),
        }
