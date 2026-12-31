import os
from typing import List

from app.domain.interfaces import DocumentParser, ParsedRecord


class TextParser(DocumentParser):
    """Fallback parser for plain text, markdown, logs, config, and source code."""

    extensions = {
        ".txt", ".md", ".markdown", ".log",
        ".yaml", ".yml", ".py", ".js", ".html", ".xml",
    }

    def parse(self, file_bytes: bytes, filename: str) -> List[ParsedRecord]:
        try:
            text = file_bytes.decode("utf-8", errors="replace").strip()
            if text:
                ext = os.path.splitext(filename)[1].lower().lstrip(".") or "text"
                return [
                    ParsedRecord(
                        text=text,
                        metadata={"source": filename, "type": ext},
                    )
                ]
        except Exception as exc:
            print(f"Error decoding text file {filename}: {exc}")
        return []
