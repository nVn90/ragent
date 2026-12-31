from typing import List

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile,
)

from app.core.config import Settings
from app.core.container import get_ingestion_service, get_settings, get_task_store
from app.core.task_store import TaskStore, run_background_task
from app.ingestion.service import IngestionService
from app.schemas.ingest import (
    IngestDirectoryRequest,
    IngestSampleRequest,
    IngestUrlRequest,
)

router = APIRouter(prefix="/api/ingest", tags=["Ingestion"])


def _check_upload_size(size: int, max_bytes: int, filename: str) -> None:
    if size > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File '{filename}' exceeds max upload size ({max_bytes // (1024 * 1024)} MB).",
        )


@router.get("/task/{task_id}")
def get_task_status(task_id: str, task_store: TaskStore = Depends(get_task_store)):
    task = task_store.get(task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.post("/sample")
def ingest_sample(
    background_tasks: BackgroundTasks,
    req: IngestSampleRequest = IngestSampleRequest(),
    ingestion_service: IngestionService = Depends(get_ingestion_service),
    task_store: TaskStore = Depends(get_task_store),
    settings: Settings = Depends(get_settings),
):
    """Ingest the default mongo.pdf file from the project repository."""
    sample_pdf_path = settings.resolve_sample_pdf_path()
    if not sample_pdf_path.exists():
        raise HTTPException(
            status_code=404,
            detail=f"File {sample_pdf_path.name} not found in workspace.",
        )

    task_id = task_store.create()
    background_tasks.add_task(
        run_background_task,
        task_store,
        task_id,
        ingestion_service.ingest_file_path,
        str(sample_pdf_path),
        req.chunk_size,
        req.chunk_overlap,
    )
    return {"task_id": task_id, "status": "processing"}


@router.post("/upload")
async def ingest_upload(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    chunk_size: int = Form(400),
    chunk_overlap: int = Form(20),
    ingestion_service: IngestionService = Depends(get_ingestion_service),
    task_store: TaskStore = Depends(get_task_store),
    settings: Settings = Depends(get_settings),
):
    """Upload a single file, split, embed, and index in PostgreSQL (pgvector)."""
    contents = await file.read()
    filename = file.filename or "upload.txt"
    _check_upload_size(len(contents), settings.max_upload_bytes, filename)

    task_id = task_store.create()
    background_tasks.add_task(
        run_background_task,
        task_store,
        task_id,
        ingestion_service.ingest_file_bytes,
        contents,
        filename,
        chunk_size,
        chunk_overlap,
    )
    return {"task_id": task_id, "status": "processing"}


@router.post("/upload-batch")
async def ingest_upload_batch(
    background_tasks: BackgroundTasks,
    files: List[UploadFile] = File(...),
    chunk_size: int = Form(400),
    chunk_overlap: int = Form(20),
    ingestion_service: IngestionService = Depends(get_ingestion_service),
    task_store: TaskStore = Depends(get_task_store),
    settings: Settings = Depends(get_settings),
):
    """Upload multiple files or folder contents simultaneously."""
    files_data = []
    for upload in files:
        contents = await upload.read()
        filename = upload.filename or "upload.txt"
        _check_upload_size(len(contents), settings.max_upload_bytes, filename)
        files_data.append((contents, filename))

    task_id = task_store.create()
    background_tasks.add_task(
        run_background_task,
        task_store,
        task_id,
        ingestion_service.ingest_batch_files,
        files_data,
        chunk_size,
        chunk_overlap,
    )
    return {"task_id": task_id, "status": "processing"}


@router.post("/directory")
def ingest_directory(
    background_tasks: BackgroundTasks,
    req: IngestDirectoryRequest,
    ingestion_service: IngestionService = Depends(get_ingestion_service),
    task_store: TaskStore = Depends(get_task_store),
):
    """Recursively scan and ingest all supported files from a local directory path."""
    task_id = task_store.create()
    background_tasks.add_task(
        run_background_task,
        task_store,
        task_id,
        ingestion_service.ingest_directory_path,
        req.directory_path,
        req.chunk_size,
        req.chunk_overlap,
    )
    return {"task_id": task_id, "status": "processing"}


@router.post("/url")
def ingest_url(
    background_tasks: BackgroundTasks,
    req: IngestUrlRequest,
    ingestion_service: IngestionService = Depends(get_ingestion_service),
    task_store: TaskStore = Depends(get_task_store),
):
    """Fetch, parse, chunk, embed, and index a list of URLs."""
    task_id = task_store.create()
    background_tasks.add_task(
        run_background_task,
        task_store,
        task_id,
        ingestion_service.ingest_urls,
        req.urls,
        req.chunk_size,
        req.chunk_overlap,
    )
    return {"task_id": task_id, "status": "processing"}
