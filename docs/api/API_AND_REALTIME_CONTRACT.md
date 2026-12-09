# API & Real-Time Contract (Phase 5)

Backend is authoritative. All actions are validated server-side. Views are computed per player and never include opponents' hands or draw-pile order.

## Conventions

- REST base path: `/api`
- Guest auth header: `x-guest-token: <token>`
- Socket auth: `io(url, { auth: { token } })`
- Every game action may include `expectedVersion`; a mismatch is rejected with `stale_state`.
- Errors use `{ ok: false, code, message }`; socket rejections also emit `action:rejected`.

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

`RoomView`: `{ roomId, hostPlayerId, status, config, players[], gameId, invitationPath }`.

## Socket.IO client -> server events

| Event | Payload | Effect |
|---|---|---|
| `room:join` | `{ roomId }` | Join room (validated), subscribe to updates |
| `room:leave` | `{ roomId }` | Leave room before start |
| `room:ready` | `{ roomId, ready }` | Set readiness |
| `room:start` | `{ roomId }` | Host starts the game |
| `game:state` | `{ gameId }` | Re-send caller's `game:view` |
| `game:dealer_discard` | `{ gameId, cardInstanceId, expectedVersion? }` | Dealer opens the round |
| `game:draw` | `{ gameId, source: 'pile' \| 'discard', expectedVersion? }` | Draw a card |
| `game:lay_melds` | `{ gameId, melds: MeldInput[], expectedVersion? }` | Lay initial/additional melds |
| `game:add_to_meld` | `{ gameId, meldId, cardInstanceId, expectedVersion? }` | Add card to a table meld |
| `game:replace_joker` | `{ gameId, meldId, cardInstanceId, expectedVersion? }` | Swap a natural card for a meld joker |
| `game:discard` | `{ gameId, cardInstanceId, expectedVersion? }` | Discard to end turn |
| `game:next_round` | `{ gameId, expectedVersion? }` | Deal the next round |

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
  openingMinimum, discardThreshold, myPlayerId, hasOpened,
  myHand: CardInstance[],                     // owner only
  opponents: [{ playerId, displayName, handCount, connected, hasOpened, score }],
  drawPileCount,                              // count only, never order
  discardPileTop: CardInstance | null,
  discardPileCount,
  tableMelds: Meld[],
  scores: Record<playerId, number>,
  allowedActions: string[]
}
```

## State synchronization

- Each accepted mutation increments `stateVersion`.
- Clients that send `expectedVersion` receive `stale_state` if outdated; clients should call `game:state` to resync.
- All mutations emit fresh `game:view` to every player's private socket room.

## Error codes

`invalid_session`, `not_in_game`, `not_your_turn`, `invalid_turn_state`, `must_draw_first`, `no_cards_to_draw`, `discard_empty`, `discard_threshold_not_met`, `card_not_in_hand`, `invalid_meld:*`, `opening_minimum_not_met`, `must_meld_discard_draw`, `cannot_discard_joker_with_natural`, `must_keep_card_to_discard`, `stale_state`, `missing_game_id`, `not_enough_players`, `too_many_players`, `room_full`, `room_already_started`, `players_not_ready`, `not_host`, `game_not_found`.
