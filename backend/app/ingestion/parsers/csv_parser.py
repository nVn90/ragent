import csv
import io
from typing import List

from app.domain.interfaces import DocumentParser, ParsedRecord


class CsvParser(DocumentParser):
    extensions = {".csv"}

    def parse(self, file_bytes: bytes, filename: str) -> List[ParsedRecord]:
        records: List[ParsedRecord] = []
        try:
            text_content = file_bytes.decode("utf-8", errors="replace")
            reader = csv.reader(io.StringIO(text_content))
            headers: List[str] = []
            lines: List[str] = []

            for r_idx, row in enumerate(reader):
                if not headers:
                    headers = row
                    continue
                pairs = [
                    f"{headers[i]}={row[i]}"
                    for i in range(min(len(headers), len(row)))
                    if row[i].strip()
                ]
                if pairs:
                    lines.append(f"Row {r_idx}: {', '.join(pairs)}")

            if lines:
                records.append(
                    ParsedRecord(
                        text=f"CSV Dataset: {filename}\n" + "\n".join(lines),
                        metadata={"source": filename, "type": "csv"},
                    )
                )
        except Exception as exc:
            print(f"Error parsing csv {filename}: {exc}")
        return records
