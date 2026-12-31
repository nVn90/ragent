import json
from typing import List

from app.domain.interfaces import DocumentParser, ParsedRecord


class JsonParser(DocumentParser):
    extensions = {".json"}

    def parse(self, file_bytes: bytes, filename: str) -> List[ParsedRecord]:
        text_content = file_bytes.decode("utf-8", errors="replace")
        try:
            data = json.loads(text_content)
            pretty = json.dumps(data, indent=2)
            text = f"JSON Document: {filename}\n{pretty}"
        except json.JSONDecodeError:
            text = text_content

        if not text.strip():
            return []
        return [
            ParsedRecord(
                text=text,
                metadata={"source": filename, "type": "json"},
            )
        ]
