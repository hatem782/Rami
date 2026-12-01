# tunisian-rami-backend

NestJS + TypeScript authoritative backend for Tunisian Rami.

## Stack
- NestJS (TypeScript)
- PostgreSQL
- Prisma **6.3.1** (pinned; do not upgrade to Prisma 7 for this setup)
- Socket.IO (real-time)

## Responsibilities (authoritative)
- Player/guest identity & sessions
- Rooms, invites, presence, membership
- Game setup/lifecycle, deck/shuffle/deal, turn/move validation
- Combination/rules validation, scoring, round/game completion
- Persistence/history, REST + Socket.IO APIs, reconnection

Frontend is never trusted for legality.

## Setup
1. Copy `.env.example` to `.env` and set values (especially `DATABASE_URL` supplied by owner; **do not commit**).
2. Install:
   ```bash
   npm install
   ```
3. Prisma (after DB is configured):
   ```bash
   npm run prisma:generate
   npm run prisma:migrate:dev
   ```
4. Run dev:
   ```bash
   npm run start:dev
   ```

## Scripts
- `npm run start:dev` - dev server (watch)
- `npm run build` - production build
- `npm run start:prod` - run built app
- `npm run lint` - ESLint
- `npm run test` - unit tests
- `npm run test:e2e` - e2e tests
- `npm run prisma:generate` - generate Prisma client (6.3.1)
- `npm run prisma:migrate:dev` - dev migration
- `npm run prisma:studio` - Prisma Studio

## Environment
See `.env.example`. Required: `DATABASE_URL`, `PORT`, `WEB_ORIGIN`. `SESSION_SECRET` required when auth/session is implemented.

## API conventions
- REST prefix: `/api`
- Health: `GET /api/health`
- CORS origin from `WEB_ORIGIN` (configurable for prod)

## Architecture boundaries
- Independent repo (no monorepo/shared packages/separate game-engine repo).
- Game logic lives inside NestJS backend.
- REST/Socket contracts must be renderer-independent (2D now, 3D later).
