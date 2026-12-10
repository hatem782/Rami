# Tunisian Rami — Game State Model (as implemented)

This document reflects the **current implementation** (Phase 3–6). It supersedes the earlier draft. Source of truth: `project/tunisian-rami-backend/src/game/domain/types.ts`.

## Server-side authoritative state

```ts
GameState {
  gameId: string
  roomId: string
  rulesetId: string                 // default 'tunisian-rami'
  rulesetVersion: string            // default '1.0.0'
  stateVersion: number              // increments on every accepted mutation (touch())
  status: GameStatus                // waiting|ready|dealing|in_progress|round_complete|game_complete|cancelled
  turnStatus: TurnStatus            // must_draw|may_meld|must_discard
  rules: GameRules { playerCount, openingMinimum, man3a, totalRounds }
  players: PlayerState[]
  playerOrder: string[]             // seating + turn order (clockwise)
  currentPlayerId: string | null
  dealerPlayerId: string | null
  discardThreshold: number          // current discard-pickup minimum (rising)
  drawPile: CardInstance[]          // PRIVATE order
  discardPile: CardInstance[]       // PUBLIC top only in views
  tableMelds: Meld[]                // PUBLIC
  roundNumber: number
  turnNumber: number
  dealerDiscardDone: boolean
  hasDrawnThisTurn: boolean
  mustMeldCardId: string | null     // set after discard-pickup: that card must be melded
  discardPickupSourcePlayerId: string | null  // for zal3a attribution
  lastDiscarderPlayerId: string | null
  roundResults: RoundResult[]
  lastRoundResult?: RoundResult
  winnerPlayerIds: string[]         // all tied-lowest winners at game end
  createdAt: ISODate
  updatedAt: ISODate
}

PlayerState {
  playerId, displayName, seatIndex
  hand: CardInstance[]              // PRIVATE
  hasOpened: boolean
  openedValue: number
  tableValue: number                // running value laid on the table
  score: number                     // cumulative across rounds
  connected: boolean                // NOTE: currently static (see audit F-06)
}

Meld {
  meldId, type: 'sequence' | 'group', cards: CardInstance[]
  jokerRepresentation?: { cardInstanceId, rank }
  ownerPlayerId
}
```

## Card identity

```ts
CardInstance {
  cardInstanceId: string   // deterministic: '<deckId>-<suit>-<rank>' or '<deckId>-joker-<n>'
  deckId: 'A' | 'B'        // A = blue back, B = red back (visual identity only)
  suit: 'hearts'|'diamonds'|'clubs'|'spades'|'joker'
  rank: 'A'|'2'..'10'|'J'|'Q'|'K'|'JOKER'
  joker: boolean
}
```

Two physical cards may share a face but always have a distinct `cardInstanceId` and possibly a different `deckId`. Ids are deterministic; authorization (not id secrecy) is the security boundary.

## Player-specific view (sent to clients)

```ts
PlayerGameView {
  gameId, roomId, rulesetId, stateVersion, status, turnStatus
  currentPlayerId, dealerPlayerId, playerOrder
  roundNumber, totalRounds, openingMinimum, discardThreshold
  dealerDiscardDone, myPlayerId, hasOpened
  myHand: CardInstance[]                       // owner only
  opponents: [{ playerId, displayName, handCount, connected, hasOpened, score }]
  drawPileCount: number                        // never order
  discardPileTop: CardInstance | null
  discardPileCount: number
  tableMelds: Meld[]
  scores: Record<playerId, number>
  winnerPlayerIds: string[]
  allowedActions: string[]                     // UX hint; server still validates
}
```

`allowedActions` values: `dealer_discard`, `draw_from_pile`, `draw_from_discard`, `layout_melds`, `add_to_meld`, `replace_joker`, `discard`.

## Room state (separate from game state)

```ts
Room {
  roomId: string            // 6-char code
  hostPlayerId: string
  status: 'waiting'|'ready'|'starting'|'in_progress'|'finished'|'cancelled'|'expired'
  config: { minPlayers, maxPlayers, openingMinimum(51|71), totalRounds }
  players: [{ playerId, displayName, ready, connected, isHost, seatIndex }]
  gameId: string | null
  createdAt, updatedAt
}
// RoomView adds invitationPath: '/?join=<roomId>'
```

## Privacy rules (hard requirements — all hold)

- Never send opponents' `hands`; only `handCount`.
- Never send draw-pile order; only `drawPileCount`.
- Only `discardPileTop` + count are exposed (stricter than required).
- Never expose session tokens or internal stack traces in views.
- Views are always computed server-side per authenticated player (`getPlayerView`).

## State transitions (as implemented)

```text
create -> dealing -> in_progress
in_progress --(last discard leaves no natural cards)--> round_complete
round_complete --(nextRound, rounds remaining)--> dealing -> in_progress
round_complete --(roundNumber >= totalRounds)--> game_complete
```

Room: `waiting -> ready -> starting -> in_progress`; `waiting|ready -> cancelled` when emptied. (Room does not yet transition to `finished` when the game ends — audit F-09.)

## Turn model

Pre-play: the dealer must `dealerDiscard` (dealer-only). Then each turn:
`must_draw` → (`drawFromPile` | `drawFromDiscard`) → `may_meld` → optional meld/add/replace → `discard` → next player `must_draw`.
Discard-pickup sets `mustMeldCardId`; discarding another card first is rejected (`must_meld_discard_draw`).
