import io
from typing import List

import openpyxl

from app.domain.interfaces import DocumentParser, ParsedRecord


class ExcelParser(DocumentParser):
    extensions = {".xlsx", ".xls"}

    def parse(self, file_bytes: bytes, filename: str) -> List[ParsedRecord]:
        records: List[ParsedRecord] = []
        try:
            wb = openpyxl.load_workbook(io.BytesIO(file_bytes), data_only=True)
            for sheet_name in wb.sheetnames:
                ws = wb[sheet_name]
                rows_data: List[str] = []
                headers: List[str] = []

                for row_idx, row in enumerate(ws.iter_rows(values_only=True)):
                    if not any(row):
                        continue
                    str_cells = [str(c).strip() if c is not None else "" for c in row]
                    if not headers:
                        headers = str_cells
                        continue

                    row_pairs = [
                        f"{headers[h_idx] if h_idx < len(headers) and headers[h_idx] else f'Col{h_idx + 1}'}: {val}"
                        for h_idx, val in enumerate(str_cells)
                        if val
                    ]
                    if row_pairs:
                        rows_data.append(f"Row {row_idx}: " + ", ".join(row_pairs))

                if rows_data:
                    sheet_text = (
                        f"Spreadsheet: {filename} | Sheet: {sheet_name}\n"
                        + "\n".join(rows_data)
                    )
                    records.append(
                        ParsedRecord(
                            text=sheet_text,
                            metadata={
                                "source": filename,
                                "type": "excel",
                                "sheet": sheet_name,
                                "row_count": len(rows_data),
                            },
                        )
                    )
        except Exception as exc:
            print(f"Error parsing excel {filename}: {exc}")
        return records
