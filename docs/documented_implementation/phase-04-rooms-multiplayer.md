# Phase 4 — Rooms, Players, Sessions, Multiplayer (Implementation Log)

Status: **in-memory implementation complete and tested**. Persistence to PostgreSQL/Prisma is deferred until domain models and a live database are available.

## Decision (Task 4.1)

Guest identity model: **server-issued opaque guest token**. The backend creates a random 32-byte hex token and a stable `playerId` on first visit. Clients send the token via `x-guest-token` header (HTTP) and `auth.token` (Socket.IO). No accounts required.

## What was built

| Task | File | Notes |
|---|---|---|
| 4.1 Guest identity | `src/players/players.types.ts` | Token + stable playerId, no registration. |
| 4.2 Sessions | `src/players/players.service.ts`, `players.controller.ts` | `POST /api/players/guest`, `GET /api/players/me`; create/restore/validate; in-memory store. |
| 4.3 Room creation | `src/rooms/rooms.service.ts`, `rooms.controller.ts` | 6-char uppercase code, creator = host, config validation. |
| 4.4 Joining | `rooms.service.ts` | Capacity, duplicate-safe, availability checks. |
| 4.5 Leaving | `rooms.service.ts` | Host reassignment; cancel when empty; block leave mid-game. |
| 4.6 Readiness | `rooms.service.ts` | Per-player ready; room `waiting` -> `ready`. |
| 4.7 Lifecycle | `rooms.types.ts` | waiting/ready/starting/in_progress/finished/cancelled/expired. |
| 4.8 Invitation links | `rooms.service.ts` (`invitationPath`) | `/?join=:roomId` (frontend also accepts `/join/:roomId`); no private data in URL. |
| 4.9 Socket membership | `src/realtime/realtime.gateway.ts` | `room:join`/`room:leave`; server-validated before joining Socket.IO room. |
| 4.10 Presence | `realtime.gateway.ts`, `rooms.service.ts` | Connect/disconnect updates and broadcasts `room:updated`. |
| 4.11 Reconnection | `realtime.gateway.ts` | Token-based re-association on connect; `session:ready`; presence resume. |
| 4.12 Tests | `players.service.spec.ts`, `rooms.service.spec.ts` | Session creation/restore, join/duplicate/full, ready/start, host transfer, cancel, presence. |

## HTTP endpoints

- `POST /api/players/guest` `{ displayName }` -> `{ playerId, displayName, token }`
- `GET /api/players/me` (header `x-guest-token`) -> `{ playerId, displayName }`
- `POST /api/rooms` `{ config? }` -> room view
- `GET /api/rooms` -> caller's rooms
- `GET /api/rooms/:roomId` -> room view
- `POST /api/rooms/:roomId/join`
- `POST /api/rooms/:roomId/leave`
- `POST /api/rooms/:roomId/ready` `{ ready }`
- `POST /api/rooms/:roomId/start` -> `{ room, view }`

## Socket.IO events

- Client: `room:join`, `room:leave`, `room:ready`, `room:start`, `ping`
- Server: `session:ready`, `room:updated`, `game:started`, `pong`

## Deferred / follow-ups

- Persist sessions, rooms, and games to PostgreSQL via Prisma (schema still placeholder).
- Full Socket.IO game action handlers (`draw`, `lay_melds`, `discard`, etc.) — Phase 5, wired to `GameEngine`.
- State-version rejection and event envelope — Phase 5.
- Reconnect-to-turn and abandonment timeout policy — needs owner policy.

## Verification

- `npm run build` PASS
- `npm run lint` PASS
- `npx jest --runInBand` PASS (57 tests)
