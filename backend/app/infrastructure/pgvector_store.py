import re
from typing import Any, Dict, List, Optional, Sequence

from pgvector import Vector
from pgvector.psycopg import register_vector
from psycopg import connect, sql
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

from app.domain.interfaces import VectorStore

_IDENTIFIER_RE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
_MAX_HNSW_VECTOR_DIMS = 2000
_MAX_HNSW_HALFVEC_DIMS = 4000


def _validate_identifier(name: str, label: str) -> str:
    if not _IDENTIFIER_RE.match(name):
        raise ValueError(
            f"Invalid SQL {label} '{name}'. Use only letters, numbers, and underscores."
        )
    return name


class PgVectorStore(VectorStore):
    """PostgreSQL + pgvector implementation of VectorStore."""

    def __init__(
        self,
        database_url: str,
        database_name: str = "rag",
        table_name: str = "rag_documents",
        index_name: str = "rag_documents_embedding_hnsw_idx",
        dimensions: int = 3072,
        connect_timeout: int = 5,
    ) -> None:
        self._database_url = database_url
        self._database_name = database_name
        self._table_name = _validate_identifier(table_name, "table name")
        self._index_name = _validate_identifier(index_name, "index name")
        self._dimensions = int(dimensions)
        self._connect_timeout = connect_timeout
        self._schema_ready = False

    def _require_url(self) -> str:
        if not self._database_url:
            raise RuntimeError(
                "PostgreSQL DATABASE_URL is not configured. Set DATABASE_URL in backend/.env."
            )
        return self._database_url

    def _connect(self, register_vec: bool = True):
        conn = connect(
            self._require_url(),
            connect_timeout=self._connect_timeout,
            row_factory=dict_row,
        )
        if register_vec:
            try:
                register_vector(conn)
            except Exception:
                # Vector extension may not exist yet on first boot; caller will create it.
                pass
        return conn

    def _use_halfvec_index(self, dimensions: int) -> bool:
        return _MAX_HNSW_VECTOR_DIMS < dimensions <= _MAX_HNSW_HALFVEC_DIMS

    def _ensure_schema(self, conn) -> None:
        """Idempotently enable pgvector extension and create documents table."""
        conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
        register_vector(conn)
        conn.execute(
            sql.SQL(
                """
                CREATE TABLE IF NOT EXISTS {table} (
                    id BIGSERIAL PRIMARY KEY,
                    text TEXT NOT NULL,
                    metadata JSONB NOT NULL DEFAULT '{{}}'::jsonb,
                    embedding vector({dims}) NOT NULL,
                    created_at DOUBLE PRECISION NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW())
                )
                """
            ).format(
                table=sql.Identifier(self._table_name),
                dims=sql.Literal(self._dimensions),
            )
        )
        conn.commit()
        self._schema_ready = True

    def _open_ready_conn(self):
        conn = self._connect(register_vec=True)
        if not self._schema_ready:
            self._ensure_schema(conn)
        return conn

    def update_connection_url(self, database_url: str) -> None:
        self._database_url = database_url
        self._schema_ready = False

    def health(self) -> Dict[str, Any]:
        db_connected = False
        doc_count = 0
        index_status = "NOT_CREATED"
        index_ready = False
        pgvector_version: Optional[str] = None
        indexes_found: List[Dict[str, Any]] = []

        if self._database_url:
            try:
                with self._open_ready_conn() as conn:
                    db_connected = True

                    ext_row = conn.execute(
                        "SELECT extversion FROM pg_extension WHERE extname = 'vector'"
                    ).fetchone()
                    pgvector_version = ext_row["extversion"] if ext_row else None

                    count_row = conn.execute(
                        sql.SQL("SELECT COUNT(*) AS cnt FROM {table}").format(
                            table=sql.Identifier(self._table_name)
                        )
                    ).fetchone()
                    doc_count = int(count_row["cnt"]) if count_row else 0

                    idx_rows = conn.execute(
                        """
                        SELECT indexname, indexdef
                        FROM pg_indexes
                        WHERE schemaname = 'public'
                          AND tablename = %s
                          AND (indexdef ILIKE '%%hnsw%%' OR indexdef ILIKE '%%ivfflat%%')
                        """,
                        (self._table_name,),
                    ).fetchall()
                    for row in idx_rows:
                        name = row["indexname"]
                        indexes_found.append(
                            {
                                "name": name,
                                "status": "READY",
                                "queryable": True,
                            }
                        )
                        if name == self._index_name:
                            index_status = "READY"
                            index_ready = True
            except Exception as exc:
                print(f"PostgreSQL status check error: {exc}")
                index_status = "UNKNOWN"

        return {
            "db_connected": db_connected,
            "vector_store": "PostgreSQL (pgvector)",
            "pgvector_version": pgvector_version,
            "database": self._database_name,
            "collection": self._table_name,
            "table": self._table_name,
            "document_count": doc_count,
            "index_name": self._index_name,
            "index_status": index_status,
            "index_ready": index_ready,
            "search_indexes": indexes_found,
        }

    def ensure_search_index(self, dimensions: int) -> Dict[str, Any]:
        dims = int(dimensions or self._dimensions)
        with self._open_ready_conn() as conn:
            existing = conn.execute(
                """
                SELECT indexname, indexdef
                FROM pg_indexes
                WHERE schemaname = 'public'
                  AND tablename = %s
                  AND indexname = %s
                """,
                (self._table_name, self._index_name),
            ).fetchone()
            if existing:
                return {
                    "status": "already_exists",
                    "index": {
                        "name": existing["indexname"],
                        "definition": existing["indexdef"],
                    },
                }

            if dims <= _MAX_HNSW_VECTOR_DIMS:
                stmt = sql.SQL(
                    "CREATE INDEX IF NOT EXISTS {idx} ON {table} "
                    "USING hnsw (embedding vector_cosine_ops)"
                ).format(
                    idx=sql.Identifier(self._index_name),
                    table=sql.Identifier(self._table_name),
                )
                index_mode = "hnsw_vector_cosine"
            elif dims <= _MAX_HNSW_HALFVEC_DIMS:
                # pgvector HNSW caps plain vector at 2000 dims; halfvec supports up to 4000 dims.
                stmt = sql.SQL(
                    "CREATE INDEX IF NOT EXISTS {idx} ON {table} "
                    "USING hnsw ((embedding::halfvec({dims})) halfvec_cosine_ops)"
                ).format(
                    idx=sql.Identifier(self._index_name),
                    table=sql.Identifier(self._table_name),
                    dims=sql.Literal(dims),
                )
                index_mode = "hnsw_halfvec_cosine"
            else:
                raise ValueError(
                    f"pgvector HNSW supports at most {_MAX_HNSW_HALFVEC_DIMS} dimensions (got {dims})."
                )

            conn.execute(stmt)
            conn.commit()
            return {"status": "created", "name": self._index_name, "mode": index_mode}

    def insert_documents(self, documents: Sequence[Dict[str, Any]]) -> int:
        if not documents:
            return 0

        insert_sql = sql.SQL(
            """
            INSERT INTO {table} (text, metadata, embedding, created_at)
            VALUES (%s, %s, %s, COALESCE(%s, EXTRACT(EPOCH FROM NOW())))
            """
        ).format(table=sql.Identifier(self._table_name))

        rows = [
            (
                doc["text"],
                Jsonb(doc.get("metadata", {})),
                Vector(doc["embedding"]),
                doc.get("created_at"),
            )
            for doc in documents
        ]

        with self._open_ready_conn() as conn:
            with conn.cursor() as cur:
                cur.executemany(insert_sql, rows)
            conn.commit()
        return len(rows)

    def count_documents(self) -> int:
        if not self._database_url:
            return 0
        with self._open_ready_conn() as conn:
            row = conn.execute(
                sql.SQL("SELECT COUNT(*) AS cnt FROM {table}").format(
                    table=sql.Identifier(self._table_name)
                )
            ).fetchone()
            return int(row["cnt"]) if row else 0

    def distinct_sources(self) -> List[str]:
        if not self._database_url:
            return []
        try:
            with self._open_ready_conn() as conn:
                rows = conn.execute(
                    sql.SQL(
                        "SELECT DISTINCT metadata->>'source' AS src "
                        "FROM {table} WHERE metadata->>'source' IS NOT NULL"
                    ).format(table=sql.Identifier(self._table_name))
                ).fetchall()
                return [row["src"] for row in rows if row.get("src")]
        except Exception:
            return []

    def vector_search(
        self,
        query_embedding: List[float],
        limit: int = 5,
        num_candidates: int = 100,
    ) -> List[Dict[str, Any]]:
        dims = len(query_embedding) or self._dimensions
        ef_search = max(1, min(int(num_candidates), 1000))
        vec_param = Vector(query_embedding)

        with self._open_ready_conn() as conn:
            # Tune HNSW recall per transaction (SET LOCAL requires literal int).
            conn.execute(f"SET LOCAL hnsw.ef_search = {ef_search}")

            if self._use_halfvec_index(dims):
                query_sql = sql.SQL(
                    """
                    SELECT
                        text,
                        metadata,
                        1 - ((embedding::halfvec({dims})) <=> (%s::vector({dims})::halfvec({dims}))) AS score
                    FROM {table}
                    ORDER BY (embedding::halfvec({dims})) <=> (%s::vector({dims})::halfvec({dims}))
                    LIMIT %s
                    """
                ).format(
                    table=sql.Identifier(self._table_name),
                    dims=sql.Literal(dims),
                )
            else:
                query_sql = sql.SQL(
                    """
                    SELECT
                        text,
                        metadata,
                        1 - (embedding <=> %s) AS score
                    FROM {table}
                    ORDER BY embedding <=> %s
                    LIMIT %s
                    """
                ).format(table=sql.Identifier(self._table_name))

            rows = conn.execute(query_sql, (vec_param, vec_param, int(limit))).fetchall()
            return [
                {
                    "text": row["text"],
                    "metadata": row["metadata"] or {},
                    "score": float(row["score"]) if row["score"] is not None else 0.0,
                }
                for row in rows
            ]

    def list_documents(self, skip: int = 0, limit: int = 20) -> Dict[str, Any]:
        with self._open_ready_conn() as conn:
            rows = conn.execute(
                sql.SQL(
                    """
                    SELECT id, text, metadata, created_at
                    FROM {table}
                    ORDER BY id ASC
                    OFFSET %s LIMIT %s
                    """
                ).format(table=sql.Identifier(self._table_name)),
                (int(skip), int(limit)),
            ).fetchall()

            total_row = conn.execute(
                sql.SQL("SELECT COUNT(*) AS cnt FROM {table}").format(
                    table=sql.Identifier(self._table_name)
                )
            ).fetchone()

            items = [
                {
                    "id": str(row["id"]),
                    "text": row["text"],
                    "metadata": row["metadata"] or {},
                    "created_at": row["created_at"],
                }
                for row in rows
            ]
            return {
                "total": int(total_row["cnt"]) if total_row else 0,
                "skip": skip,
                "limit": limit,
                "items": items,
            }

    def clear_documents(self) -> Dict[str, Any]:
        with self._open_ready_conn() as conn:
            count_row = conn.execute(
                sql.SQL("SELECT COUNT(*) AS cnt FROM {table}").format(
                    table=sql.Identifier(self._table_name)
                )
            ).fetchone()
            deleted_count = int(count_row["cnt"]) if count_row else 0

            conn.execute(
                sql.SQL("TRUNCATE TABLE {table} RESTART IDENTITY").format(
                    table=sql.Identifier(self._table_name)
                )
            )
            conn.commit()
            return {"deleted_count": deleted_count, "remaining_count": 0}
