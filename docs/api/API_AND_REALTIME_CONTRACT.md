# API & Real-Time Contract (Phase 5)

Backend is authoritative. All actions are validated server-side. Views are computed per player and never include opponents' hands or draw-pile order.

## Conventions

- REST base path: `/api`
- Guest auth header: `x-guest-token: <token>`
- Socket auth: `io(url, { auth: { token } })`
- Every game action may include `expectedVersion`; a mismatch is rejected with `stale_state`.
- Game-action errors emit `action:rejected { action, code, message }` and return an ack `{ ok: false, code, message }` on success `{ ok: true }`.
- Room/lobby events (`room:*`) currently reject by throwing (no `action:rejected`); callers should treat a missing update as failure and resync the room (tracked gap F-07).

### Origins (CORS)

CORS is enforced on both HTTP and Socket.IO. The allowed origin(s) come from `CORS_ORIGINS` (comma-separated) or `WEB_ORIGIN`, and matching is exact (scheme + host + port), with credentials enabled.

- Browser frontend origin must be listed: e.g. `http://localhost:5433`, `https://rami.hatem-bc-projects.space:5433`, or `https://rami.hatem-bc-projects.space` behind a 443 proxy.
- The frontend must target the API at the same scheme/host the backend is served on: `VITE_API_BASE_URL`/`VITE_SOCKET_URL` (e.g. `https://rami-api.hatem-bc-projects.space:6543`).
- Socket.IO uses the same allowlist via a config-reading adapter (values from `.env` are honored at bootstrap, not import time).

## Domain identifiers

- `playerId` — stable guest id
- `roomId` — 6-char room code
- `gameId` — UUID per match
- `cardInstanceId` — unique physical card id
- `stateVersion` — increments on each accepted mutation

## REST endpoints

### Sessions
| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/players/guest` | `{ displayName }` | `{ playerId, displayName, token }` |
| GET | `/api/players/me` | — | `{ playerId, displayName }` |

### Rooms
| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/rooms` | `{ config?: { minPlayers, maxPlayers, openingMinimum, totalRounds } }` | RoomView |
| GET | `/api/rooms` | — | RoomView[] |
| GET | `/api/rooms/:roomId` | — | RoomView |
| POST | `/api/rooms/:roomId/join` | — | RoomView |
| POST | `/api/rooms/:roomId/leave` | — | `{ ok: true }` |
| POST | `/api/rooms/:roomId/ready` | `{ ready }` | RoomView |
| POST | `/api/rooms/:roomId/start` | — | `{ room: RoomView, view: PlayerGameView }` |

### Games
| Method | Path | Returns |
|---|---|---|
| GET | `/api/games/:gameId` | `PlayerGameView` for the caller |

`RoomView`: `{ roomId, hostPlayerId, status, config, players[], gameId, invitationPath }`. `invitationPath` is `/?join=<roomId>`; the SPA also accepts `/join/<roomId>` and auto-joins after session/name entry.

## Socket.IO client -> server events

| Event | Payload | Effect |
|---|---|---|
| `room:join` | `{ roomId }` | Join room (validated), subscribe to updates |
| `room:leave` | `{ roomId }` | Leave room before start |
| `room:ready` | `{ roomId, ready }` | Set readiness |
| `room:start` | `{ roomId }` | Host starts the game |
| `game:state` | `{ gameId }` | Re-send caller's `game:view` |
| `game:dealer_discard` | `{ gameId, cardInstanceId, expectedVersion? }` | Dealer opens the round (dealer only; otherwise `not_dealer`) |
| `game:draw` | `{ gameId, source: 'pile' \| 'discard', expectedVersion? }` | Draw a card |
| `game:lay_melds` | `{ gameId, melds: MeldInput[], expectedVersion? }` | Lay initial/additional melds |
| `game:add_to_meld` | `{ gameId, meldId, cardInstanceId, expectedVersion? }` | Add card to a table meld |
| `game:replace_joker` | `{ gameId, meldId, cardInstanceId, expectedVersion? }` | Swap a natural card for a meld joker |
| `game:discard` | `{ gameId, cardInstanceId, expectedVersion? }` | Discard to end turn |
| `game:next_round` | `{ gameId, expectedVersion? }` | Deal the next round (any player in the game; engine guards `round_not_complete`) |

`MeldInput`: `{ type: 'sequence' | 'group', cardInstanceIds: string[], jokerRepresentation?: { cardInstanceId, rank } }`.

## Socket.IO server -> client events

| Event | Payload | Audience |
|---|---|---|
| `session:ready` | `{ playerId, displayName }` | Connecting socket |
| `room:updated` | RoomView | Room table |
| `game:started` | `{ roomId, gameId }` | Room table |
| `game:view` | PlayerGameView | Each player's private socket room |
| `action:rejected` | `{ action, code, message }` | Acting socket |
| `pong` | `{ ok, clientId, at }` | Ping |

## PlayerGameView (documented shape)

```
{
  gameId, roomId, rulesetId, stateVersion, status, turnStatus,
  currentPlayerId, dealerPlayerId, playerOrder, roundNumber, totalRounds,
  openingMinimum, discardThreshold, dealerDiscardDone, myPlayerId, hasOpened,
  myHand: CardInstance[],                     // owner only
  opponents: [{ playerId, displayName, handCount, connected, hasOpened, score }],
  drawPileCount,                              // count only, never order
  discardPileTop: CardInstance | null,
  discardPileCount,
  tableMelds: Meld[],
  scores: Record<playerId, number>,
  winnerPlayerIds: string[],                  // populated at game_complete
  allowedActions: string[]
}
```

`allowedActions` values: `dealer_discard`, `draw_from_pile`, `draw_from_discard`,
`layout_melds`, `add_to_meld`, `replace_joker`, `discard`.

## State synchronization

- Each accepted mutation increments `stateVersion`.
- Clients that send `expectedVersion` receive `stale_state` if outdated; clients should call `game:state` to resync.
- All mutations emit fresh `game:view` to every player's private socket room.

## Error codes

Session / access: `invalid_session`, `not_in_game`, `game_not_found`, `not_host`, `missing_game_id`.
Turn / state: `not_your_turn`, `invalid_turn_state`, `must_draw_first`, `stale_state`, `round_not_complete`, `dealer_already_discarded`, `not_dealer`.
Draw: `no_cards_to_draw`, `discard_empty`, `discard_threshold_not_met`.
Melds: `invalid_meld:*`, `opening_minimum_not_met`, `not_opened`, `meld_not_found`, `meld_has_no_joker`, `replacement_must_be_natural`, `invalid_replacement:*`, `must_keep_card_to_discard`, `duplicate_card_in_melds`, `no_melds`.
Discard: `card_not_in_hand`, `must_meld_discard_draw`, `cannot_discard_joker_with_natural`.
Room/setup: `not_enough_players`, `too_many_players`, `invalid_min_players`, `invalid_max_players`, `invalid_opening_minimum`, `invalid_total_rounds`, `room_full`, `room_already_started`, `room_closed`, `room_not_found`, `players_not_ready`, `cannot_leave_in_progress`, `not_in_room`, `invalid_session`.
Generic: `action_failed`.
