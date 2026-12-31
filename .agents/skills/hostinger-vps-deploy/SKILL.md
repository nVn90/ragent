---
name: hostinger-vps-deploy
description: >-
  End-to-end deployment runbook for containerized apps on a Hostinger VPS
  running a single host-level Nginx + Certbot reverse proxy with Docker
  containers bound strictly to 127.0.0.1. Use this skill when the user asks
  to create a Dockerfile, set up docker-compose, build a GitHub Actions CI/CD
  pipeline pushing to GHCR, provision DNS/TLS/Nginx, or deploy/debug an app on
  a Hostinger VPS.
---

# Hostinger VPS Deployment Skill

Standard architecture for deploying web apps onto a Hostinger VPS:

```text
Internet (:80 / :443)
  └─ Host Nginx (systemd) + Host Certbot (certbot.timer + reload hook)
       ├── <app1>.<domain> ──► http://127.0.0.1:<port1>
       ├── <app2>.<domain> ──► http://127.0.0.1:<port2>
       └── Databases (e.g. pgvector) stay internal on Docker bridge networks
```

**Core rules**
- Bind app containers strictly to `127.0.0.1:<port>:<container_port>`. Never publish app or database ports on `0.0.0.0`.
- Build images in **GitHub Actions** and push to **GHCR** (`ghcr.io/<owner>/<repo>:<sha>` + `:latest`). The VPS only pulls pre-built images.
- Prefer an **integrated single container** when a backend serves a built SPA (e.g. FastAPI serves `/app/static` at `/` and `/api/*` for the API).
- Never print, echo, or commit secrets, `.env` files, or SSH private keys.
- Use one host-level Nginx + Certbot (`certbot.timer`). Do **not** run a competing proxy container on ports `80`/`443`.

## Workflow

Follow these steps in order, validating each stage before moving on.

### 1. Inspect the VPS First (Read-Only)
Before changing anything on the VPS, inspect running containers, ports, Nginx, and DNS:
- Check Hostinger MCP (`vps_virtual-machines_list`, `vps_ssh-keys_list-virtual-machine`, `dns_records_list`) if available.
- Over SSH, run:
  ```bash
  docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}\t{{.Status}}'
  ss -tlnp | grep -E ':(80|443|3000|5432|8000|8005|8765)\b'
  which nginx certbot; ls -la /etc/nginx/sites-enabled/ 2>/dev/null || true
  ```
- Pick an unused `127.0.0.1` host port for the new app.
- Verify the target domain's `A` record points to the VPS IP using public resolvers (`dig @1.1.1.1 +short <domain> A` and `dig @8.8.8.8 +short <domain> A`).

### 2. Create `Dockerfile`, `.dockerignore`, and `.env.example`
- Use multi-stage builds, non-root runtime user, and a `HEALTHCHECK` against a lightweight liveness endpoint (e.g. `/api/health`, NOT `/` if `/` serves a SPA).
- If using `pgvector` with >2000-dim embeddings (e.g. `text-embedding-3-large` = 3072 dims), store exact `vector(3072)` and build an HNSW **`halfvec(3072)`** expression index.
- Templates: [dockerfile-templates.md](./references/dockerfile-templates.md).

### 3. Create `docker-compose.yml` & `docker-compose.prod.yml`
- Local `docker-compose.yml`: builds from `.` for local verification.
- Production `docker-compose.prod.yml`: pulls `ghcr.io/${IMAGE_OWNER}/${IMAGE_REPO}:${IMAGE_TAG:-latest}`, binds `${BIND_HOST:-127.0.0.1}:${HOST_PORT:-8000}:<container_port>`, reads `./backend/.env` (or `./.env`), and defines a persistent named volume for any database container.
- Keep `app` workers at `1` if background tasks live in memory.
- Templates: [compose-and-nginx.md](./references/compose-and-nginx.md).

### 4. Set Up GitHub Actions CI/CD (`.github/workflows/ci-cd.yml`)
- 4 stages: `backend-ci`, `frontend-ci`, `build-and-push` (to GHCR with GHA layer cache), `deploy` (via `appleboy/ssh-action`).
- **Always validate FastAPI routes via `app.openapi()["paths"]`**, not by flattening `app.routes` (FastAPI `0.170+` preserves nested router hierarchies).
- **Transfer `docker-compose.prod.yml` as base64 inside a single `ssh-action`** instead of `appleboy/scp-action` to avoid `drone-scp` newline bugs in secrets.
- Always sanitize `VPS_APP_DIR` (`tr -d '\r\n' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//'`).
- Add `permissions: packages: read` on `deploy` so `GITHUB_TOKEN` can pull from private GHCR repos.
- Template: [github-actions-cicd.md](./references/github-actions-cicd.md).

### 5. Provision SSH Key, GitHub Secrets & VPS `.env`
1. Generate a **passphrase-free** `ed25519` deploy key (on Windows PowerShell, watch out for `-N '""'` passing literal quotes — verify with `ssh-keygen -y -P "" -f <key>` via Python/cmd):
   ```bash
   ssh-keygen -t ed25519 -C "github-actions-<app>" -f <key_path> -N ""
   ```
2. Authorize the `.pub` key on the VPS (`vps_ssh-keys_add-virtual-machine` or `~/.ssh/authorized_keys` with `700`/`600` perms).
3. Copy the private key to clipboard (never echo into chat) and add GitHub Secrets (`VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_APP_DIR` — single line, no trailing newlines/spaces, e.g. `/opt/<app>`).
4. Create `<VPS_APP_DIR>/backend/.env` (or `<VPS_APP_DIR>/.env`) with `chmod 600` using a strong generated alphanumeric DB password (avoids URL-encoding bugs in `DATABASE_URL`).

### 6. Configure Host Nginx & Certbot TLS
1. Ensure host packages exist: `apt-get install -y nginx certbot python3-certbot-nginx`.
2. Ensure `/var/www/certbot` exists and add a deploy hook `/etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh` (`#!/bin/sh\nsystemctl reload nginx\n`, `chmod +x`).
3. Add `/etc/nginx/sites-available/<domain>.conf` (template in [compose-and-nginx.md](./references/compose-and-nginx.md)), symlink to `/etc/nginx/sites-enabled/`, remove `default` if present, run `nginx -t && systemctl reload nginx`.
4. Issue TLS once DNS resolves publicly:
   ```bash
   certbot --nginx -d <domain> --non-interactive --redirect --agree-tos --register-unsafely-without-email
   ```
   *(If migrating from a Docker certbot container, copy `/etc/letsencrypt` with `cp -a` before stopping the container and verify with `certbot certificates`.)*

### 7. Verify End-to-End
Run all checks before declaring done:
1. **Local & public ports**: `ss -tlnp` confirms only host `nginx` listens on `0.0.0.0:80`/`443`; all app containers bind `127.0.0.1:<port>` and DB containers have no host port.
2. **HTTPS & redirect**:
   - `curl -fsS https://<domain>/api/health` (or app health endpoint)
   - `curl -fsS https://<domain>/api/status` reports DB connected (if applicable)
   - `curl -fsS -o /dev/null -w '%{http_code}\n' https://<domain>/` returns `200`
   - `curl -sS -o /dev/null -w '%{http_code} -> %{redirect_url}\n' http://<domain>/` returns `301 -> https://...`
3. **Existing sites**: probe every other site hosted on the same VPS to confirm zero regression.
4. **Certbot renewal**: `certbot renew --dry-run --non-interactive --no-random-sleep-on-renew --cert-name <domain>`.
5. **CI/CD pipeline**: push to `main` and confirm all 4 jobs finish `success`.
6. **Cleanup**: remind the user to delete any temporary local scratch copy of the private deploy key once stored in GitHub Secrets.

## Troubleshooting

See [troubleshooting.md](./references/troubleshooting.md) for known issues and exact fixes (FastAPI `0.170+`, `pgvector` imports & 3072-dim HNSW limits, PowerShell `ssh-keygen`, `VPS_APP_DIR` newlines, HTTP `421 Misdirected Request`, and Certbot locks/dry-run hangs).
