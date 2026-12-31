import os
import sqlite3
import tempfile
from typing import List

from app.domain.interfaces import DocumentParser, ParsedRecord


def _quote_identifier(identifier: str) -> str:
    """Safely double-quote a SQLite identifier."""
    return '"' + identifier.replace('"', '""') + '"'


class SqliteParser(DocumentParser):
    extensions = {".db", ".sqlite", ".sqlite3"}

    def __init__(self, row_limit: int = 500) -> None:
        self._row_limit = row_limit

    def parse(self, file_bytes: bytes, filename: str) -> List[ParsedRecord]:
        records: List[ParsedRecord] = []
        ext = os.path.splitext(filename)[1].lower() or ".db"
        temp_db = tempfile.NamedTemporaryFile(delete=False, suffix=ext)
        try:
            temp_db.write(file_bytes)
            temp_db.close()

            with sqlite3.connect(temp_db.name) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    "SELECT name, sql FROM sqlite_master "
                    "WHERE type='table' AND name NOT LIKE 'sqlite_%'"
                )
                tables = cursor.fetchall()

                for table_name, create_sql in tables:
                    table_lines = [f"Database: {filename} | Table: {table_name}"]
                    if create_sql:
                        table_lines.append(f"Schema: {create_sql}")

                    try:
                        quoted = _quote_identifier(table_name)
                        cursor.execute(
                            f"SELECT * FROM {quoted} LIMIT ?", (self._row_limit,)
                        )
                        col_names = (
                            [desc[0] for desc in cursor.description]
                            if cursor.description
                            else []
                        )
                        rows = cursor.fetchall()
                        for r_idx, row in enumerate(rows):
                            vals = [
                                f"{col_names[c_idx]}={row[c_idx]}"
                                for c_idx in range(len(row))
                            ]
                            table_lines.append(f"Row {r_idx + 1}: {', '.join(vals)}")

                        records.append(
                            ParsedRecord(
                                text="\n".join(table_lines),
                                metadata={
                                    "source": filename,
                                    "type": "sqlite",
                                    "table": table_name,
                                    "rows_extracted": len(rows),
                                },
                            )
                        )
                    except Exception as row_err:
                        print(f"Error reading rows from table {table_name}: {row_err}")
        finally:
            if os.path.exists(temp_db.name):
                try:
                    os.unlink(temp_db.name)
                except OSError:
                    pass
        return records
