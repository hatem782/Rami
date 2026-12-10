# Tunisian Rami

Online multiplayer Tunisian Rami web game with a React + TypeScript frontend and an authoritative NestJS + Socket.IO backend, using PostgreSQL/Prisma for persistence — built 2D-first with a future 3D client in mind.

## Repository Layout

This workspace uses **two independent applications** (no monorepo/shared packages):

- `project/tunisian-rami-backend/` — NestJS + TypeScript API, Socket.IO gateway, PostgreSQL/Prisma (Prisma **6.3.1** pinned)
- `project/tunisian-rami-frontend/` — Vite + React + TypeScript + Tailwind CSS, Socket.IO client
- `cards/` — supplied card assets (SVG/PNG), preserved as-is
- `docs/` — rules/spec/tasks and implementation notes
- `resources/` — local owner-supplied resources (not for committing secrets)

## Prerequisites

- Node.js 20+
- npm
- PostgreSQL (owner-provided connection string)

## Environment Variables

Each app has its own `.env.example`. Copy it to `.env` inside that app and fill in values.

### Backend (`project/tunisian-rami-backend/.env`)

| Variable | Required | Description | Example |
|---|---:|---|---|
| `PORT` | No | API port | `6543` |
| `NODE_ENV` | No | Node environment | `development` |
| `DATABASE_URL` | Yes | PostgreSQL connection string (owner-supplied) | `postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public` |
| `WEB_ORIGIN` | Yes | Frontend origin used for CORS/Socket.IO (exact scheme+host+port) | `http://localhost:5433` |
| `CORS_ORIGINS` | No | Comma-separated allowlist overriding `WEB_ORIGIN` (local + prod) | `http://localhost:5433,https://rami.hatem-bc-projects.space:5433` |
| `SESSION_SECRET` | When auth added | Session/auth secret | `change-me-in-local-env` |

### Frontend (`project/tunisian-rami-frontend/.env`)

| Variable | Required | Description | Example |
|---|---:|---|---|
| `VITE_API_BASE_URL` | Yes | Backend REST base URL | `http://localhost:6543/api` |
| `VITE_SOCKET_URL` | Yes | Backend Socket.IO URL | `http://localhost:6543` |

> Do **not** commit `.env` files or real credentials. `.env.example` files are safe templates.

## Quick Start

### 1) Backend

```bash
cd project/tunisian-rami-backend
cp .env.example .env   # then set DATABASE_URL and other values
npm install
# Optional until Prisma models exist — this currently fails because schema.prisma has no models:
# npm run prisma:generate
# npm run prisma:migrate:dev  # when DB is reachable and models exist
npm run start:dev
```

Health check: `GET http://localhost:6543/api/health`

### 2) Frontend

```bash
cd project/tunisian-rami-frontend
cp .env.example .env
npm install
npm run dev
```

Vite dev server: `http://localhost:5433`

## Development Notes

- Backend is authoritative for all game rules/state; frontend renders server state and submits action requests.
- Tunisian Rami rules must be confirmed before rule-dependent gameplay is hard-coded (`docs/tasks.md`, Phase 2).
- Prisma is intentionally pinned to **6.3.1** (do not upgrade to Prisma 7 for this setup).
- Card assets in `cards/` are owner-supplied and should be preserved.

## Current Status

Phases 1–5 are implemented: foundation, confirmed rules, authoritative game engine, guest sessions/rooms/presence, and the documented REST + Socket.IO contract with game actions. Phase 6 (playable 2D frontend) is implemented and building: entry → lobby → waiting room → game table → results.

- Backend: build/lint pass; `62` tests pass; runs in-memory (PostgreSQL/Prisma persistence is deferred — the schema has no models yet, and the server degrades gracefully without a DB).
- Frontend: `lint` + production build pass; live 2-client REST + Socket.IO flow verified.

Start with `docs/INTEGRITY_AUDIT.md` for the current state, rules-conformance matrix, and open gaps. Per-phase history is in `docs/documented_implementation/`.
