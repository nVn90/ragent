from typing import List, Sequence

from app.domain.interfaces import ParsedRecord, URLDocumentLoader


class LangChainWebLoader(URLDocumentLoader):
    """Fetches and parses web pages via LangChain WebBaseLoader."""

    def load(self, urls: Sequence[str]) -> List[ParsedRecord]:
        try:
            from langchain_community.document_loaders import WebBaseLoader
        except ImportError as exc:
            raise ImportError(
                "Please install beautifulsoup4 and langchain_community to use URL ingestion."
            ) from exc

        records: List[ParsedRecord] = []
        for url in urls:
            try:
                loader = WebBaseLoader(url)
                for doc in loader.load():
                    if doc.page_content and doc.page_content.strip():
                        metadata = dict(doc.metadata or {})
                        metadata.setdefault("source", url)
                        metadata["type"] = "url"
                        records.append(
                            ParsedRecord(text=doc.page_content, metadata=metadata)
                        )
            except Exception as exc:
                print(f"Error loading URL {url}: {exc}")
        return records
