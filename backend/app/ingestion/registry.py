import os
from typing import Dict, List, Set

from app.domain.interfaces import DocumentParser, ParsedRecord
from app.ingestion.parsers.csv_parser import CsvParser
from app.ingestion.parsers.docx_parser import DocxParser
from app.ingestion.parsers.excel_parser import ExcelParser
from app.ingestion.parsers.json_parser import JsonParser
from app.ingestion.parsers.pdf_parser import PdfParser
from app.ingestion.parsers.sqlite_parser import SqliteParser
from app.ingestion.parsers.text_parser import TextParser
from app.ingestion.parsers.zip_parser import ZipParser


class ParserRegistry:
    """Registry mapping file extensions to DocumentParser strategies (OCP)."""

    def __init__(self, fallback_parser: DocumentParser | None = None) -> None:
        self._parsers: Dict[str, DocumentParser] = {}
        self._fallback = fallback_parser or TextParser()

    def register(self, parser: DocumentParser) -> None:
        for ext in parser.extensions:
            self._parsers[ext.lower()] = parser

    @property
    def supported_extensions(self) -> Set[str]:
        return set(self._parsers.keys()) | set(self._fallback.extensions)

    def parse(
        self, file_bytes: bytes, filename: str, depth: int = 0
    ) -> List[ParsedRecord]:
        ext = os.path.splitext(filename)[1].lower()
        parser = self._parsers.get(ext, self._fallback)
        if isinstance(parser, ZipParser):
            return parser.parse(file_bytes, filename, depth=depth)
        return parser.parse(file_bytes, filename)


def build_default_parser_registry(
    max_zip_entries: int = 200,
    max_zip_depth: int = 3,
) -> ParserRegistry:
    """Factory registering all built-in document parsers."""
    text_parser = TextParser()
    registry = ParserRegistry(fallback_parser=text_parser)
    registry.register(PdfParser())
    registry.register(DocxParser())
    registry.register(ExcelParser())
    registry.register(SqliteParser())
    registry.register(CsvParser())
    registry.register(JsonParser())
    registry.register(text_parser)
    registry.register(
        ZipParser(
            parse_delegate=registry.parse,
            max_entries=max_zip_entries,
            max_depth=max_zip_depth,
        )
    )
    return registry
