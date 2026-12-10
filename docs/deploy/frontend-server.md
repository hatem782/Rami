# Launching the frontend on the server (Ubuntu + nginx)

Two options. **A is recommended** for a public domain; **B** matches the current nginx→Vite proxy on `127.0.0.1:5433`.

Assumptions: repo path on the server `/var/www/Ramy`, site is `rami.hatem-bc-projects.space`, nginx already has TLS for it, backend API is `rami-api.hatem-bc-projects.space:6543`.

## Get the code

```bash
cd /var/www
git clone https://github.com/hatem782/Rami.git Ramy   # first time
# or: cd /var/www/Ramy && git pull
```

## A) Production build served by nginx (recommended)

No Node process runs; nginx serves static files.

```bash
cd /var/www/Ramy/project/tunisian-rami-frontend
npm ci

cat > .env.production <<'EOF'
VITE_API_BASE_URL=https://rami-api.hatem-bc-projects.space:6543/api
VITE_SOCKET_URL=https://rami-api.hatem-bc-projects.space:6543
EOF

npm run build      # outputs ./dist
```

nginx site block (replace the dev proxy locations with this):

```nginx
root /var/www/Ramy/project/tunisian-rami-frontend/dist;
index index.html;

location / {
    try_files $uri $uri/ /index.html;
}

# long-cache hashed assets, never cache index.html
location /assets/ {
    add_header Cache-Control "public, max-age=31536000, immutable";
}
location = /index.html {
    add_header Cache-Control "no-cache";
}
```

```bash
sudo nginx -t && sudo systemctl reload nginx
```

Redeploy after changes: `git pull && npm ci && npm run build` (nginx picks up new files; no reload needed).

> Vite embeds `VITE_*` at **build time**, so set `.env.production` before `npm run build`. Because the site is HTTPS, the API must also be HTTPS (mixed content is blocked); put nginx + TLS in front of the backend's `127.0.0.1:6543` too.

## B) Vite dev server on the server (current proxy setup)

`vite.config.ts` sets `cacheDir: "vite-cache"`, so optimized deps are served from `/vite-cache/deps/...` instead of `/node_modules/.vite/...`. That means nginx's hidden-path deny (`location ~ /\.`) no longer matches them — **no nginx change is needed**; the existing `location /` proxy to `127.0.0.1:5433` works.

```bash
cd /var/www/Ramy/project/tunisian-rami-frontend
npm ci

# Point the browser at the public API (baked in when the dev server starts).
cat > .env <<'EOF'
VITE_API_BASE_URL=https://rami-api.hatem-bc-projects.space:6543/api
VITE_SOCKET_URL=https://rami-api.hatem-bc-projects.space:6543
EOF

# Restart if already running, then start detached
screen -S rami-frontend -X quit 2>/dev/null
screen -dmS rami-frontend npm run dev -- --host 127.0.0.1 --port 5433
```

- `screen -r rami-frontend` to attach (Ctrl-A, D to detach); `screen -S rami-frontend -X quit` to stop.
- `vite.config.ts` already allows `rami.hatem-bc-projects.space` and sets port 5433.
- Access is `https://rami.hatem-bc-projects.space/` through nginx (do not open 5433 publicly).
- Hard-refresh the browser after switching (the old page may reference `/node_modules/.vite/...`).

### Keep it running with systemd (optional, instead of screen)

`/etc/systemd/system/rami-frontend.service`:

```ini
[Unit]
Description=Rami frontend (Vite dev)
After=network.target

[Service]
WorkingDirectory=/var/www/Ramy/project/tunisian-rami-frontend
ExecStart=/usr/bin/npm run dev -- --host 127.0.0.1 --port 5433
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now rami-frontend
sudo systemctl status rami-frontend
```

## Verify

```bash
curl -I https://rami.hatem-bc-projects.space/            # 200, index.html
curl -I https://rami.hatem-bc-projects.space/assets/...  # 200 (option A)
ss -ltnp | grep 5433                                     # option B: loopback listener
```

Open the site, create a room in two browser windows (normal + incognito), ready, start, play.
