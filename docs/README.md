# Documentation Index

Start here when you need the current state of the project.

| Document | Purpose |
|---|---|
| [`INTEGRITY_AUDIT.md`](./INTEGRITY_AUDIT.md) | **Current state snapshot:** what was verified, rules-conformance matrix (R-01…R-21), defects fixed, open gaps, privacy/config/asset review, reproduce commands. |
| [`rules/TUNISIAN_RAMI_RULES_SPEC.md`](./rules/TUNISIAN_RAMI_RULES_SPEC.md) | Authoritative confirmed rules (R-01…R-21). |
| [`rules/GAME_STATE_MODEL.md`](./rules/GAME_STATE_MODEL.md) | As-implemented state/view shapes and privacy boundaries. |
| [`rules/GLOSSARY.md`](./rules/GLOSSARY.md) | Domain terminology (implemented behavior noted). |
| [`api/API_AND_REALTIME_CONTRACT.md`](./api/API_AND_REALTIME_CONTRACT.md) | REST endpoints, Socket.IO events, `PlayerGameView`, error codes, sync model. |
| [`deploy/nginx-rami.conf`](./deploy/nginx-rami.conf) | Nginx fix for the `/node_modules/.vite` 403 (hidden-path deny) + production static option. |
| [`deploy/frontend-server.md`](./deploy/frontend-server.md) | Launch the frontend on the Ubuntu server: production build via nginx (recommended) or Vite dev under screen/systemd. |
| [`tasks.md`](./tasks.md) | Full phase-by-phase development plan (Phase 0–10). |
| [`tunisian_rami.md`](./tunisian_rami.md) | Original project brief/notes. |
| [`documented_implementation/`](./documented_implementation/) | Per-phase implementation logs (01 → 06). |

## Run locally (background with `screen`)

Prereqs: Node 20+, npm, and GNU `screen` (Linux/macOS/WSL). On plain Windows Git Bash without `screen`, replace `screen -dmS <name> <cmd>` with `nohup <cmd> > /tmp/<name>.log 2>&1 &`.

### Backend (installs once, then runs on :6543)

```bash
cd "E:/MY SIDE PROJECT/Ramy/project/tunisian-rami-backend"
npm install
DATABASE_URL="postgresql://u:p@127.0.0.1:5999/x?connect_timeout=1&pool_timeout=1" WEB_ORIGIN="http://localhost:5433" PORT=6543 screen -dmS rami-backend npm run start:dev
```

### Frontend (installs once, then runs on :5433)

```bash
cd "E:/MY SIDE PROJECT/Ramy/project/tunisian-rami-frontend"
npm install
screen -dmS rami-frontend npm run dev
```

Manage sessions:

```bash
screen -ls              # list
screen -r rami-backend  # attach (Ctrl-A, D to detach)
screen -r rami-frontend
screen -S rami-backend -X quit   # stop
screen -S rami-frontend -X quit
```

Open http://localhost:5433. The dummy `DATABASE_URL` only satisfies env validation while persistence is deferred (stores are in-memory; restarting the backend wipes rooms/games). Local env files already point the frontend at `http://localhost:6543` for REST and sockets.

## CORS & deployment origins

CORS is enabled for **both** HTTP (`app.enableCors`) and Socket.IO (custom `ConfiguredSocketIoAdapter`, which reads config at bootstrap so `.env` values are honored).

- CORS origin matching is exact and includes scheme + host + **port**. `WEB_ORIGIN` must equal the browser's frontend origin.
- `CORS_ORIGINS` (optional) is a comma-separated allowlist that overrides `WEB_ORIGIN`; use it for local + production at once.
- Planned production hosts: frontend `rami.hatem-bc-projects.space`, backend `rami-api.hatem-bc-projects.space`; ports 5433 / 6543.
- Vite (`vite.config.ts`) uses `server.allowedHosts` / `preview.allowedHosts` (domain + `.hatem-bc-projects.space` + localhost). Add any new frontend hostname there or Vite returns **"Blocked request. This host is not allowed."**

If directly exposed on those ports:

```dotenv
# backend
PORT=6543
WEB_ORIGIN=https://rami.hatem-bc-projects.space:5433
CORS_ORIGINS=https://rami.hatem-bc-projects.space:5433

# frontend build (.env.production)
VITE_API_BASE_URL=https://rami-api.hatem-bc-projects.space:6543/api
VITE_SOCKET_URL=https://rami-api.hatem-bc-projects.space:6543
```

If a TLS reverse proxy terminates on 443, omit the port (`https://rami.hatem-bc-projects.space` / `https://rami-api.hatem-bc-projects.space`) and use `http://` for local dev. Origin scheme must match what the browser actually uses.

## Implementation logs

- [`phase-01-initialization.md`](./documented_implementation/phase-01-initialization.md)
- [`phase-02-rules-model.md`](./documented_implementation/phase-02-rules-model.md)
- [`phase-03-game-engine.md`](./documented_implementation/phase-03-game-engine.md)
- [`phase-04-rooms-multiplayer.md`](./documented_implementation/phase-04-rooms-multiplayer.md)
- [`phase-05-api-realtime-contract.md`](./documented_implementation/phase-05-api-realtime-contract.md)
- [`phase-06-frontend.md`](./documented_implementation/phase-06-frontend.md)

## Quick verification

```bash
# Backend
cd project/tunisian-rami-backend && npm run build && npm run lint && npx jest --runInBand

# Frontend
cd project/tunisian-rami-frontend && npm run lint && npm run build
```
