# Hostinger VPS Deployment Troubleshooting

Common failures seen in production and their exact fixes:

| Symptom | Root Cause | Fix |
|---|---|---|
| `ImportError: cannot import name 'Vector' from 'pgvector.psycopg'` | `Vector` is exported from root `pgvector`, not `pgvector.psycopg` | Use `from pgvector import Vector` and `from pgvector.psycopg import register_vector` |
| `ERROR: column cannot have more than 2000 dimensions for hnsw index` | pgvector HNSW caps plain `vector` at 2,000 dims (`text-embedding-3-large` is 3,072) | Store `vector(3072)` and index with `USING hnsw ((embedding::halfvec(3072)) halfvec_cosine_ops)` (supports up to 4,000 dims) |
| CI route check sees only 5 routes (`/`, `/docs`, `/openapi.json`, `/redoc`, `/docs/oauth2-redirect`) | FastAPI `0.170+` keeps nested `APIRouter` objects inside `app.routes` instead of flattening | Check routes with `app.openapi()['paths']` instead of iterating `app.routes` |
| `Error: can't connect without a private SSH key or password` | `VPS_SSH_KEY` secret missing or empty in GitHub | Add the full private key (`-----BEGIN OPENSSH PRIVATE KEY-----` ... `END`) to `VPS_SSH_KEY` |
| PowerShell `ssh-keygen -N '""'` creates a key with passphrase `""` | Windows PowerShell 5.1 strips outer quotes | Verify with Python `subprocess.run(["ssh-keygen", "-y", "-P", "", "-f", key_path])`; strip accidental passphrase via `ssh-keygen -p -P '""' -N "" -f <key>` |
| `drone-scp` fails with `status 127` / `cd: ***  : No such file or directory` / `mkdir: File name too long` | `VPS_APP_DIR` secret contains trailing spaces or pasted multi-line text | Set `VPS_APP_DIR` to a single clean line (e.g. `/opt/atlasrag`); avoid `scp-action` and sync compose via base64 inside `ssh-action` |
| `failed to copy: httpReadSeeker: ... not found` right after GHCR push | Brief GHCR blob propagation lag immediately after push | Retry `docker compose pull` (or pull the exact `:<sha>` tag) |
| `nginx: bind() to 0.0.0.0:80 failed (Address already in use)` during `apt install nginx` | Existing Docker proxy (Caddy/Nginx) still holds `80`/`443` | Expected during prep — finish `nginx -t`, then stop the Docker proxy and run `systemctl enable --now nginx` |
| `certbot renew --dry-run` hangs indefinitely | Default random sleep or stale process lock | Pass `--non-interactive --no-random-sleep-on-renew --cert-name <domain>` |
| `pkill -f 'certbot renew'` kills the SSH command itself | `-f` matches the SSH shell command string | Match with `ps aux | grep '[c]ertbot'` or target exact PID |
| `HTTP 421 Misdirected Request` behind Nginx | Upstream app validates the `Host` header against an allowlist (e.g. `agentos`) | Add the public domain to the app's allowed hosts config in its compose/env file |
| `certbot --nginx` says DNS not resolved on VPS right after adding record | VPS local resolver negative cache | Verify with `dig @1.1.1.1 +short <domain> A` and `dig @8.8.8.8 +short <domain> A`; Certbot queries authoritative NS directly |
| Background ingestion tasks lose status across requests | Multiple Uvicorn workers don't share in-memory `TaskStore` | Keep `--workers 1` until `TaskStore` is backed by Redis or PostgreSQL |
