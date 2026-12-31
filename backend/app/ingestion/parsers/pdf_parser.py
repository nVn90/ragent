import io
from typing import List

from pypdf import PdfReader

from app.domain.interfaces import DocumentParser, ParsedRecord


class PdfParser(DocumentParser):
    extensions = {".pdf"}

    def parse(self, file_bytes: bytes, filename: str) -> List[ParsedRecord]:
        records: List[ParsedRecord] = []
        try:
            reader = PdfReader(io.BytesIO(file_bytes))
            for page_idx, page in enumerate(reader.pages):
                text = page.extract_text()
                if text and text.strip():
                    records.append(
                        ParsedRecord(
                            text=text.strip(),
                            metadata={
                                "source": filename,
                                "type": "pdf",
                                "page": page_idx + 1,  # Consistent 1-indexed pages
                            },
                        )
                    )
        except Exception as exc:
            print(f"Error parsing PDF {filename}: {exc}")
        return records
