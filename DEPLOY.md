# Deploying Integrated AgenticRAG + PostgreSQL (`pgvector`) on `ragent.scorpionshadow.io`

Everything runs on your Hostinger VPS via Docker Compose:
- **`db`**: `pgvector/pgvector:pg16` with persistent volume `pgdata` (private on Docker bridge network — port `5432` is never exposed publicly).
- **`app`**: single integrated image from root `Dockerfile` where FastAPI serves `/api/*` and the compiled React/Vite SPA at `/`.
- **Host Reverse Proxy**: Nginx + Certbot (or Caddy) terminates HTTPS for `ragent.scorpionshadow.io` → `http://127.0.0.1:8000`.

> **3072-dim Vector Indexing Note**: OpenAI `text-embedding-3-large` produces 3072-dim vectors. `PgVectorStore` stores exact float32 `vector(3072)` and creates an HNSW **`halfvec(3072)`** cosine expression index automatically when you click **Verify / Ensure Search Index** (or call `POST /api/index/create`), bypassing pgvector's 2000-dim limit on plain `vector` HNSW indexes.

## 1. DNS & Hostinger VPS Setup

1. **DNS**: Create an `A` record for `ragent.scorpionshadow.io` pointing to your Hostinger VPS IP.
2. **Create app directory & env file** on the VPS:
   ```bash
   mkdir -p /opt/atlasrag/backend
   nano /opt/atlasrag/backend/.env
   ```
   Set the following values (based on `backend/.env.example`):
   ```env
   POSTGRES_DB=rag
   POSTGRES_USER=rag_user
   POSTGRES_PASSWORD=<generate-a-strong-password>
   DATABASE_URL=postgresql://rag_user:<same-strong-password>@db:5432/rag
   TABLE_NAME=rag_documents
   INDEX_NAME=rag_documents_embedding_hnsw_idx

   OPENAI_API_KEY=sk-...
   EMBEDDING_MODEL=text-embedding-3-large
   EMBEDDING_DIMENSIONS=3072
   DEFAULT_LLM_MODEL=gpt-4o
   EVALUATOR_LLM_MODEL=gpt-4o-mini

   CORS_ORIGINS=https://ragent.scorpionshadow.io
   MAX_UPLOAD_BYTES=52428800
   ```
   *(If your password has special URL characters like `@`, `:`, `/`, or `#`, URL-encode them in `DATABASE_URL` or use an alphanumeric password.)*
3. **Firewall**: Allow OpenSSH, `80`, and `443`. Ports `8000` and `5432` remain private.

## 2. Host Reverse Proxy (HTTPS)

### Option A — Host Nginx + Certbot
```nginx
server {
    listen 80;
    server_name ragent.scorpionshadow.io;

    client_max_body_size 55M;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 30s;
        proxy_send_timeout 180s;
        proxy_read_timeout 180s;
    }
}
```
```bash
sudo ln -s /etc/nginx/sites-available/ragent.scorpionshadow.io /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d ragent.scorpionshadow.io
```

### Option B — Caddy (automatic HTTPS)
```caddy
ragent.scorpionshadow.io {
    request_body {
        max_size 55MB
    }
    reverse_proxy 127.0.0.1:8000
}
```

## 3. GitHub Repository Secrets

Under **Settings → Secrets and variables → Actions**:

| Secret | Value |
|---|---|
| `VPS_HOST` | Hostinger VPS IP or hostname |
| `VPS_USER` | SSH username |
| `VPS_SSH_KEY` | Private SSH key authorized on VPS |
| `VPS_PORT` | SSH port *(optional, defaults to `22`)* |
| `VPS_APP_DIR` | `/opt/atlasrag` |
| `GHCR_USERNAME` | *(Optional)* GitHub username |
| `GHCR_TOKEN` | *(Optional)* PAT with `read:packages` scope |

Optional **Repository Variables**:
- `HOST_PORT` (defaults to `8000`)
- `BIND_HOST` (defaults to `127.0.0.1`)

## 4. Local Run & Backups

```bash
# Run locally (starts PostgreSQL pgvector + integrated FastAPI/React app)
docker compose up --build

# Backup PostgreSQL on the VPS
docker exec atlasrag-pgvector pg_dump -U rag_user rag | gzip > rag_backup_$(date +%F).sql.gz

# Restore backup on the VPS
gunzip -c rag_backup_YYYY-MM-DD.sql.gz | docker exec -i atlasrag-pgvector psql -U rag_user rag
```
