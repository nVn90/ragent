from abc import ABC, abstractmethod
from threading import Lock
from typing import Any, Callable, Dict, Optional
import uuid


class TaskStore(ABC):
    """Abstraction for tracking background ingestion jobs (DIP)."""

    @abstractmethod
    def create(self) -> str:
        ...

    @abstractmethod
    def get(self, task_id: str) -> Optional[Dict[str, Any]]:
        ...

    @abstractmethod
    def mark_completed(self, task_id: str, result: Any) -> None:
        ...

    @abstractmethod
    def mark_error(self, task_id: str, error: str) -> None:
        ...


class InMemoryTaskStore(TaskStore):
    """Thread-safe in-memory task store with bounded retention."""

    def __init__(self, max_tasks: int = 200) -> None:
        self._tasks: Dict[str, Dict[str, Any]] = {}
        self._lock = Lock()
        self._max_tasks = max_tasks

    def create(self) -> str:
        task_id = str(uuid.uuid4())
        with self._lock:
            self._evict_oldest_if_needed()
            self._tasks[task_id] = {"status": "processing"}
        return task_id

    def get(self, task_id: str) -> Optional[Dict[str, Any]]:
        with self._lock:
            entry = self._tasks.get(task_id)
            return dict(entry) if entry is not None else None

    def mark_completed(self, task_id: str, result: Any) -> None:
        with self._lock:
            if task_id in self._tasks:
                self._tasks[task_id] = {"status": "completed", "result": result}

    def mark_error(self, task_id: str, error: str) -> None:
        with self._lock:
            if task_id in self._tasks:
                self._tasks[task_id] = {"status": "error", "error": error}

    def _evict_oldest_if_needed(self) -> None:
        while len(self._tasks) >= self._max_tasks:
            oldest_key = next(iter(self._tasks))
            del self._tasks[oldest_key]


def run_background_task(
    task_store: TaskStore,
    task_id: str,
    func: Callable[..., Any],
    *args: Any,
    **kwargs: Any,
) -> None:
    """Execute a callable and persist its outcome in the given TaskStore."""
    try:
        result = func(*args, **kwargs)
        task_store.mark_completed(task_id, result)
    except Exception as exc:
        task_store.mark_error(task_id, str(exc))
