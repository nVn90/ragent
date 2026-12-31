# GitHub Actions CI/CD Template (GHCR + Hostinger VPS)

Save as `.github/workflows/ci-cd.yml`. Key hardening built in:
- Validates FastAPI routes via `app.openapi()['paths']` (works on FastAPI `0.170+`).
- Transfers `docker-compose.prod.yml` as base64 over a single `ssh-action` (avoids `appleboy/scp-action` newline bugs).
- Strips `\r\n` and surrounding whitespace from `VPS_APP_DIR`.
- Grants `permissions: packages: read` to `deploy` for private GHCR pulls.
- Verifies `/api/health`, SPA HTML at `/`, and `"db_connected":true` from `/api/status`.

```yaml
name: CI/CD — Build & Deploy

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:

concurrency:
  group: app-${{ github.ref }}
  cancel-in-progress: true

env:
  REGISTRY: ghcr.io

jobs:
  backend-ci:
    name: Backend CI
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: backend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
          cache: "pip"
          cache-dependency-path: backend/requirements.txt
      - run: |
          python -m pip install --upgrade pip
          pip install -r requirements.txt
      - run: python -m compileall -q main.py app tests
      - name: Verify FastAPI app imports & OpenAPI routes
        run: |
          python -c "
          from main import app
          schema = app.openapi()
          assert '/api/health' in schema['paths'], 'Missing /api/health'
          assert '/api/status' in schema['paths'], 'Missing /api/status'
          print(f'Verified {len(schema[\"paths\"])} API paths')
          "

  frontend-ci:
    name: Frontend CI
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: "npm"
          cache-dependency-path: frontend/package-lock.json
      - run: npm ci
      - run: npm run lint
      - run: npm run build

  build-and-push:
    name: Build & Push Integrated Image
    needs: [backend-ci, frontend-ci]
    if: github.event_name != 'pull_request'
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    outputs:
      owner: ${{ steps.repo.outputs.owner }}
      repo: ${{ steps.repo.outputs.repo }}
    steps:
      - uses: actions/checkout@v4
      - id: repo
        run: |
          echo "owner=$(echo "${{ github.repository_owner }}" | tr '[:upper:]' '[:lower:]')" >> "$GITHUB_OUTPUT"
          echo "repo=$(echo "${{ github.event.repository.name }}" | tr '[:upper:]' '[:lower:]')" >> "$GITHUB_OUTPUT"
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v6
        with:
          context: .
          file: ./Dockerfile
          push: true
          tags: |
            ${{ env.REGISTRY }}/${{ steps.repo.outputs.owner }}/${{ steps.repo.outputs.repo }}:latest
            ${{ env.REGISTRY }}/${{ steps.repo.outputs.owner }}/${{ steps.repo.outputs.repo }}:${{ github.sha }}
          cache-from: type=gha,scope=integrated
          cache-to: type=gha,mode=max,scope=integrated

  deploy:
    name: Deploy to Hostinger VPS
    needs: [build-and-push]
    if: github.event_name != 'pull_request'
    runs-on: ubuntu-latest
    environment: production
    permissions:
      contents: read
      packages: read
    steps:
      - uses: actions/checkout@v4
      - id: compose
        run: echo "b64=$(base64 -w0 docker-compose.prod.yml)" >> "$GITHUB_OUTPUT"
      - uses: appleboy/ssh-action@v1.2.0
        env:
          IMAGE_OWNER: ${{ needs.build-and-push.outputs.owner }}
          IMAGE_REPO: ${{ needs.build-and-push.outputs.repo }}
          IMAGE_TAG: ${{ github.sha }}
          VPS_APP_DIR: ${{ secrets.VPS_APP_DIR }}
          COMPOSE_B64: ${{ steps.compose.outputs.b64 }}
          GHCR_USER: ${{ secrets.GHCR_USERNAME || github.actor }}
          GHCR_TOKEN: ${{ secrets.GHCR_TOKEN || secrets.GITHUB_TOKEN }}
          BIND_HOST: ${{ vars.BIND_HOST || '127.0.0.1' }}
          HOST_PORT: ${{ vars.HOST_PORT || '8000' }}
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USER }}
          key: ${{ secrets.VPS_SSH_KEY }}
          port: ${{ secrets.VPS_PORT || 22 }}
          envs: IMAGE_OWNER,IMAGE_REPO,IMAGE_TAG,VPS_APP_DIR,COMPOSE_B64,GHCR_USER,GHCR_TOKEN,BIND_HOST,HOST_PORT
          script: |
            set -euo pipefail
            VPS_APP_DIR="$(printf '%s' "$VPS_APP_DIR" | tr -d '\r\n' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
            mkdir -p "$VPS_APP_DIR"
            cd "$VPS_APP_DIR"
            printf '%s' "$COMPOSE_B64" | base64 -d > docker-compose.prod.yml

            if [ ! -f backend/.env ]; then
              echo "ERROR: $VPS_APP_DIR/backend/.env is missing!"
              exit 1
            fi

            echo "$GHCR_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin

            IMAGE_OWNER="$IMAGE_OWNER" IMAGE_REPO="$IMAGE_REPO" IMAGE_TAG="$IMAGE_TAG" \
              BIND_HOST="$BIND_HOST" HOST_PORT="$HOST_PORT" \
              docker compose -f docker-compose.prod.yml pull

            IMAGE_OWNER="$IMAGE_OWNER" IMAGE_REPO="$IMAGE_REPO" IMAGE_TAG="$IMAGE_TAG" \
              BIND_HOST="$BIND_HOST" HOST_PORT="$HOST_PORT" \
              docker compose -f docker-compose.prod.yml up -d --remove-orphans

            docker image prune -f

            for i in $(seq 1 15); do
              if curl -fsS "http://127.0.0.1:${HOST_PORT}/api/health" >/dev/null; then
                break
              fi
              sleep 2
            done

            curl -fsS "http://127.0.0.1:${HOST_PORT}/api/health"
            echo ""
            curl -fsS "http://127.0.0.1:${HOST_PORT}/" | grep -q '<div id="root">'
            STATUS_JSON=$(curl -fsS "http://127.0.0.1:${HOST_PORT}/api/status")
            echo "$STATUS_JSON" | grep -q '"db_connected":true' || {
              echo "ERROR: database did not report db_connected:true"
              exit 1
            }
            echo "Deployment complete!"
```

## Required GitHub Secrets
| Secret | Example |
|---|---|
| `VPS_HOST` | `<vps-public-ip>` |
| `VPS_USER` | `root` |
| `VPS_SSH_KEY` | Full contents of passphrase-free `ed25519` private key |
| `VPS_APP_DIR` | `/opt/<app>` (single line, no trailing spaces/newlines!) |
| `VPS_PORT` | *(Optional)* defaults to `22` |
| `GHCR_USERNAME` / `GHCR_TOKEN` | *(Optional)* PAT with `read:packages` for private repos |
