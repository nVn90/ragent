import io
from typing import List

import docx

from app.domain.interfaces import DocumentParser, ParsedRecord


class DocxParser(DocumentParser):
    extensions = {".docx", ".doc"}

    def parse(self, file_bytes: bytes, filename: str) -> List[ParsedRecord]:
        records: List[ParsedRecord] = []
        try:
            doc = docx.Document(io.BytesIO(file_bytes))
            parts = [p.text.strip() for p in doc.paragraphs if p.text and p.text.strip()]

            for t_idx, table in enumerate(doc.tables):
                table_rows = []
                for row in table.rows:
                    row_cells = [
                        cell.text.strip().replace("\n", " ")
                        for cell in row.cells
                        if cell.text.strip()
                    ]
                    if row_cells:
                        table_rows.append(" | ".join(row_cells))
                if table_rows:
                    parts.append(f"\n[Table {t_idx + 1}]\n" + "\n".join(table_rows))

            full_text = "\n\n".join(parts).strip()
            if full_text:
                records.append(
                    ParsedRecord(
                        text=full_text,
                        metadata={"source": filename, "type": "docx"},
                    )
                )
        except Exception as exc:
            print(f"Error parsing docx {filename}: {exc}")
        return records
