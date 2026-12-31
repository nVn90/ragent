# Docker Compose & Host Nginx Templates

## 1. Production `docker-compose.prod.yml` (with self-hosted `pgvector`)

```yaml
services:
  db:
    image: pgvector/pgvector:pg16
    container_name: <app>-pgvector
    restart: unless-stopped
    env_file:
      - ./backend/.env
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks:
      - app-net
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $${POSTGRES_USER:-rag_user} -d $${POSTGRES_DB:-rag}"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 10s

  app:
    image: ghcr.io/${IMAGE_OWNER}/${IMAGE_REPO}:${IMAGE_TAG:-latest}
    container_name: <app>
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    env_file:
      - ./backend/.env
    # Strictly localhost — host Nginx terminates TLS
    ports:
      - "${BIND_HOST:-127.0.0.1}:${HOST_PORT:-8000}:8000"
    networks:
      - app-net
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health')"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 15s

volumes:
  pgdata:

networks:
  app-net:
    driver: bridge
```

*(For apps without a database, drop `db`, `depends_on`, `volumes`, and `networks`.)*

## 2. Production `backend/.env.example`

```env
POSTGRES_DB=rag
POSTGRES_USER=rag_user
POSTGRES_PASSWORD=change_me_to_an_alphanumeric_strong_password
DATABASE_URL=postgresql://rag_user:change_me_to_an_alphanumeric_strong_password@db:5432/rag
TABLE_NAME=rag_documents
INDEX_NAME=rag_documents_embedding_hnsw_idx

OPENAI_API_KEY=sk-...
CORS_ORIGINS=https://<domain>
MAX_UPLOAD_BYTES=52428800
```

## 3. Host Nginx Site Config (`/etc/nginx/sites-available/<domain>.conf`)

Create an HTTP-only block first if DNS is not yet live; then run `certbot --nginx -d <domain> --non-interactive --redirect --agree-tos --register-unsafely-without-email`.

For apps with existing certs (or after Certbot runs):

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name <domain>;

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 301 https://$host$request_uri;
    }
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name <domain>;

    ssl_certificate     /etc/letsencrypt/live/<domain>/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/<domain>/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_session_cache   shared:SSL:10m;
    ssl_session_timeout 10m;

    # Match backend upload limit + multipart overhead
    client_max_body_size 55M;

    location / {
        proxy_pass http://127.0.0.1:<port>;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        # Uncomment for WebSockets / streaming:
        # proxy_set_header Upgrade $http_upgrade;
        # proxy_set_header Connection "upgrade";
        # proxy_buffering off;
        proxy_read_timeout 180s;
        proxy_send_timeout 180s;
    }
}
```

Enable & validate:

```bash
ln -sfn /etc/nginx/sites-available/<domain>.conf /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```

## 4. Certbot Auto-Renewal Hook

```bash
mkdir -p /var/www/certbot /etc/letsencrypt/renewal-hooks/deploy
printf '#!/bin/sh\nsystemctl reload nginx\n' > /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
chmod +x /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
systemctl enable --now certbot.timer
```
