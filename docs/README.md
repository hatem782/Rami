# Documentation Index

Start here when you need the current state of the project.

| Document | Purpose |
|---|---|
| [`INTEGRITY_AUDIT.md`](./INTEGRITY_AUDIT.md) | **Current state snapshot:** what was verified, rules-conformance matrix (R-01…R-21), defects fixed, open gaps, privacy/config/asset review, reproduce commands. |
| [`rules/TUNISIAN_RAMI_RULES_SPEC.md`](./rules/TUNISIAN_RAMI_RULES_SPEC.md) | Authoritative confirmed rules (R-01…R-21). |
| [`rules/GAME_STATE_MODEL.md`](./rules/GAME_STATE_MODEL.md) | As-implemented state/view shapes and privacy boundaries. |
| [`rules/GLOSSARY.md`](./rules/GLOSSARY.md) | Domain terminology (implemented behavior noted). |
| [`api/API_AND_REALTIME_CONTRACT.md`](./api/API_AND_REALTIME_CONTRACT.md) | REST endpoints, Socket.IO events, `PlayerGameView`, error codes, sync model. |
| [`tasks.md`](./tasks.md) | Full phase-by-phase development plan (Phase 0–10). |
| [`tunisian_rami.md`](./tunisian_rami.md) | Original project brief/notes. |
| [`documented_implementation/`](./documented_implementation/) | Per-phase implementation logs (01 → 06). |

## Run locally (background with `screen`)

Prereqs: Node 20+, npm, and GNU `screen` (Linux/macOS/WSL). On plain Windows Git Bash without `screen`, replace `screen -dmS <name> <cmd>` with `nohup <cmd> > /tmp/<name>.log 2>&1 &`.

### Backend (installs once, then runs on :4001)

```bash
cd "E:/MY SIDE PROJECT/Ramy/project/tunisian-rami-backend"
npm install
DATABASE_URL="postgresql://u:p@127.0.0.1:5999/x?connect_timeout=1&pool_timeout=1" WEB_ORIGIN="http://localhost:4000" PORT=4001 screen -dmS rami-backend npm run start:dev
```

### Frontend (installs once, then runs on :4000)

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

Open http://localhost:4000. The dummy `DATABASE_URL` only satisfies env validation while persistence is deferred (stores are in-memory; restarting the backend wipes rooms/games). Frontend defaults already target `http://localhost:4001` for REST and sockets.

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
