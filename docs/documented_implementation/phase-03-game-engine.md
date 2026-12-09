# Phase 3 — Backend Game Engine (Implementation Log)

Status: **core engine implemented and unit-tested** (framework-independent domain inside `src/game/domain`). REST/Socket action wiring remains for Phase 5.

## What was built

| Task | File | Notes |
|---|---|---|
| 3.1 Card/deck creation | `src/game/domain/deck.ts` | 2 decks × 52 + 4 jokers = 108. Unique `cardInstanceId`, `deckId` A/B. |
| 3.2 Secure shuffle | `src/game/domain/deck.ts` | Fisher–Yates with injectable `RandomFn`; production uses `Math.random`, tests seed a PRNG. |
| 3.3 Dealing | `src/game/domain/game-engine.ts` | Dealer 15, others 14; dealer discards 1 to start round. |
| 3.4 Sequence validation | `src/game/domain/meld-validation.ts` | Same suit, consecutive, min 3; A-2-3 and J-Q-K-A ok; K-A-2 rejected; <=1 joker; chosen joker position; >=2 naturals. |
| 3.5 Group validation | `src/game/domain/meld-validation.ts` | Same rank, 3–4 cards, distinct suits, <=1 joker, >=2 naturals. |
| 3.6 Opening validation | `src/game/domain/game-engine.ts` | Initial melds in one turn must total >= opening minimum (51 default; 71 option via config). |
| 3.7 Joker rules | `src/game/domain/meld-validation.ts`, `game-engine.ts` | Substitute, chosen position, replace in group/sequence, cannot discard joker while holding a natural. |
| 3.8 Table operations | `src/game/domain/game-engine.ts` | `layoutMelds`, `addToMeld`, `replaceMeldJoker`; table rearrangement intentionally not implemented (R-14). |
| 3.9 Turn management | `src/game/domain/game-engine.ts` | `drawFromPile`, `drawFromDiscard`, `discard`, `advanceTurn`, per-turn flags. |
| 3.10 Round/scoring | `src/game/domain/scoring.ts`, `game-engine.ts` | Hand penalties, not-opened 100, zal3a +50, b’tafdhil +100/joker, kabout = 50. |
| 3.11 Move processor | `src/game/domain/game-engine.ts` | Validates state/turn/ownership; rejects without mutating on validation failure. |
| 3.12 Unit tests | `*.spec.ts` (44 tests) | Deck, shuffle, dealing, sequences/groups, jokers, opening, turns, going out, privacy, scoring. |
| 3.13 Service wiring | `src/game/game.service.ts` | In-memory `Map<gameId, GameEngine>` with view + meld helpers. |

## Rule interpretations encoded (flag to owner if different)

- **Rising discard threshold (R-06):** global `discardThreshold` starts at opening minimum and rises to the highest opening value placed. Pickup allowed when the player has opened and their on-table value >= threshold.
- **Opening/joker value:** joker counts as 10 toward opening totals (consistent with hand value).
- **Going out (R-16/R-20):** round ends when a player discards and has **no natural cards left** in hand (zero cards or only leftover jokers). No natural terss required (R-20).
- **B’tafdhil (R-17):** leftover closer jokers are +100 each to a chosen opponent; default target is the next seat clockwise when not chosen.
- **Zal3a (R-17):** +50 when the winner closed after taking the prior player’s discard.
- **Match end (R-18):** fixed configured rounds; lowest total wins; all players tied for lowest are winners.

## Verification

- `npm run build` PASS
- `npm run lint` PASS
- `npx jest --runInBand` PASS (44 tests)

## Next

- Phase 4: guest sessions, rooms, membership, presence, reconnection.
- Phase 5: expose engine through REST + Socket.IO with action envelope, state versioning, and rejection format.
