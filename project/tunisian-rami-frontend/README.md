# tunisian-rami-frontend

Vite + React + TypeScript + Tailwind frontend for Tunisian Rami.

## Stack
- Vite, React, TypeScript
- Tailwind CSS
- Socket.IO Client

## Responsibilities
- Lobby/room/game UI, 2D table/card rendering
- Interaction feedback (selection/drag/arrange/animations)
- Display server-authoritative state; backend validates all moves

## Setup
1. Copy `.env.example` to `.env`.
2. Install:
   ```bash
   npm install
   ```
3. Run dev:
   ```bash
   npm run dev
   ```

## Scripts
- `npm run dev` - Vite dev server
- `npm run build` - typecheck + production build
- `npm run preview` - preview production build
- `npm run lint` - oxlint

## Environment (Vite, browser-exposed)
- `VITE_API_BASE_URL` - backend REST base (e.g. `http://localhost:4001/api`)
- `VITE_SOCKET_URL` - backend Socket.IO URL

## Architecture boundaries
- Independent repo; no monorepo/shared packages.
- Keep rendering separate from API/socket services.
- Uses same logical backend contract as future 3D frontend.
