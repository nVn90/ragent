import io
import zipfile
from typing import Callable, List

from app.domain.interfaces import DocumentParser, ParsedRecord


class ZipParser(DocumentParser):
    """Composite parser delegating extracted archive members back to the registry."""

    extensions = {".zip"}

    def __init__(
        self,
        parse_delegate: Callable[[bytes, str, int], List[ParsedRecord]],
        max_entries: int = 200,
        max_depth: int = 3,
    ) -> None:
        self._parse_delegate = parse_delegate
        self._max_entries = max_entries
        self._max_depth = max_depth

    def parse(
        self, file_bytes: bytes, filename: str, depth: int = 0
    ) -> List[ParsedRecord]:
        if depth >= self._max_depth:
            print(f"Max ZIP recursion depth ({self._max_depth}) reached for {filename}.")
            return []

        records: List[ParsedRecord] = []
        try:
            with zipfile.ZipFile(io.BytesIO(file_bytes)) as archive:
                members = [
                    name
                    for name in archive.namelist()
                    if not name.startswith("__MACOSX/") and not name.endswith("/")
                ]
                for name in members[: self._max_entries]:
                    inner_bytes = archive.read(name)
                    records.extend(self._parse_delegate(inner_bytes, name, depth + 1))
        except Exception as exc:
            print(f"Error extracting zip {filename}: {exc}")
        return records
