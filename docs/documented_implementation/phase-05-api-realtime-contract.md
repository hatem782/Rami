# Phase 5 — Stable API & Real-Time Contract (Implementation Log)

Status: **contract documented, game actions wired to the engine over Socket.IO, contract tests passing.**

## Deliverables

| Task | Result |
|---|---|
| 5.1 REST endpoints | `GET/POST /api/players`, `/api/rooms`, `/api/games/:gameId` implemented; documented in `docs/api/API_AND_REALTIME_CONTRACT.md`. |
| 5.2 Client events | `room:*`, `game:state`, `game:dealer_discard`, `game:draw`, `game:lay_melds`, `game:add_to_meld`, `game:replace_joker`, `game:discard`, `game:next_round`. |
| 5.3 Server events | `session:ready`, `room:updated`, `game:started`, `game:view` (private), `action:rejected`, `pong`. |
| 5.4 Envelope/error | `{ ok, code, message }` acks; `action:rejected { action, code, message }`; documented error code list. |
| 5.5 Sync/ordering | `stateVersion` in every view; optional `expectedVersion` -> `stale_state`; per-player resync via `game:state`. |
| 5.6 Contract tests | `src/realtime/contract.spec.ts` — view shape, privacy, action mapping, stable rejection codes. |

## Notes

- Private views are emitted to per-player socket rooms (`player:<id>`); public room updates go to `room:<roomId>`.
- The acting player's busy/validation errors never mutate state (engine validates before mutation).
- `game:next_round` is currently allowed to any player in the game; host-only restriction is a follow-up once the UI defines the control.

## Verification

- `npm run build` PASS
- `npm run lint` PASS
- `npx jest --runInBand` PASS (60 tests)
