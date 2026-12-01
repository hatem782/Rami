# Tunisian Rami — Game State Model (Draft)

This defines the *shape* and privacy boundaries. Rule-dependent fields/transitions marked TBD.

## Server-side authoritative state (conceptual)

```ts
GameState {
  gameId: string
  roomId: string
  rulesetId: string
  rulesetVersion: string
  stateVersion: number            // increments on every accepted mutation
  status: GameStatus              // waiting|ready|dealing|in_progress|round_complete|game_complete|cancelled
  turnStatus: TurnStatus          // TBD by rules (e.g. must_draw|may_meld|must_discard)
  playerOrder: PlayerId[]         // seating/turn order
  currentPlayerId: PlayerId | null
  dealerPlayerId?: PlayerId | null

  hands: Record<PlayerId, CardInstanceId[]>   // PRIVATE
  drawPile: CardInstanceId[]                  // PRIVATE order
  discardPile: CardInstanceId[]               // PUBLIC content/order as rules allow
  tableMelds: TableMeld[]                     // PUBLIC

  scores: Record<PlayerId, number>
  roundNumber: number
  turnNumber: number
  createdAt: ISODate
  updatedAt: ISODate
  winnerPlayerId?: PlayerId | null
}
```

## Card identity

```ts
CardInstance {
  cardInstanceId: string   // unique per physical card
  deckId: 'A' | 'B'        // A=blue back, B=red back
  suit: 'hearts'|'diamonds'|'clubs'|'spades'|'joker'
  rank: 'A'|'2'|'3'|'4'|'5'|'6'|'7'|'8'|'9'|'10'|'J'|'Q'|'K'|'JOKER'
  joker: boolean
}
```

Two physical cards may share face (suit+rank) but **must** have different `cardInstanceId` and may have different `deckId`.

## Player-specific game view (sent to client)

```ts
PlayerGameView {
  gameId, roomId, rulesetId, stateVersion, status, turnStatus
  currentPlayerId, playerOrder
  myHand: CardInstance[]                 // only owner
  opponents: Array<{ playerId, displayName, handCount, connected, score? }>
  drawPileCount: number                  // never order
  discardPileTop?: CardInstance | null   // exact discard visibility TBD
  discardPileCount?: number
  tableMelds: TableMeld[]
  scores: Record<PlayerId, number>
  allowedActions?: ActionType[]          // optional UX hint; server still validates
}
```

## Privacy rules (hard requirements)
- Never send opponents' `hands`.
- Never send `drawPile` order or hidden card IDs.
- Never expose server secrets, session tokens, or internal stack traces in game views.
- Player view must be computed server-side per authenticated player.

## State transitions (draft)

```text
waiting_for_players -> ready_to_start -> dealing -> in_progress
in_progress -> round_complete -> (dealing | game_complete)
any active non-terminal -> cancelled (policy TBD)
```

Valid actions per state are rule-dependent and must be enforced by authoritative move processor.
