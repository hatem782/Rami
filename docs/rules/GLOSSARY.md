# Tunisian Rami — Domain Glossary

Use these terms consistently in backend code, docs, and API contracts. Terms marked (implemented) now have confirmed behavior in the engine.

| Term | Definition | Notes |
|---|---|---|
| Player | A participant in a room/game, identified by a server-issued guest token + stable `playerId`. | Display name is not authentication. |
| Guest session | Server-issued opaque 32-byte hex token bound to a `playerId`. | Sent as `x-guest-token` (HTTP) and `auth.token` (Socket.IO). |
| Room | Lobby container with a 6-char code, host, capacity, and lifecycle. | `waiting/ready/starting/in_progress/finished/cancelled/expired`. |
| Match / Game | A session that contains one or more rounds. | Keyed by `gameId` (UUID); runtime term is **Game**. |
| Round | A deal-to-completion segment producing scores. | Fixed `totalRounds` configured pre-game. |
| Turn | The active player's action window. | `must_draw → may_meld → discard`. |
| Dealer | Player who starts the round; gets 15 cards and makes the mandatory opening discard. | First dealer random; next dealer is the next clockwise player. |
| Deck | Configured physical card set. | 2 standard decks + 4 jokers = 108. Deck A=blue back, B=red back (visual only). |
| Card instance | A unique physical card with stable `cardInstanceId`. | Deterministic id; duplicate faces across decks remain distinct. |
| Hand | Cards held privately by a player. | Never exposed to opponents; only `handCount` is public. |
| Draw pile | Face-down pile players draw from. | Server-only order; clients see count only. |
| Discard pile | Face-up discard area. | Clients see top card + count only. |
| Melding / Laying | Placing valid combinations on the table. | Requires a prior draw; opening rule applies once. |
| Combination / Meld | A valid sequence or group on the table. | Public state. |
| Sequence / Run (implemented) | Same-suit consecutive run, ≥3; A-2-3 and J-Q-K-A valid; wrap invalid; ≤1 joker filling a gap; ≥2 naturals. | Joker position is chosen when a sequence is staged. |
| Group / Set (implemented) | Same rank, 3–4 cards, one per suit; ≤1 joker; ≥2 naturals. | No duplicate suits even with two decks. |
| Joker (implemented) | Wild card substituting in a meld; counts as 10 for value; cannot be discarded while holding a natural; in-hand at round end = 10. | Replaceable by the exact natural card (sequence) or matching rank (group). |
| Opening / Man3a (implemented) | First melds laid in one turn must total ≥ the configured minimum (51 default, 71 option). | Values: A/J/Q/K/10 = 10, 2–9 face, joker = 10. |
| Discard pickup (implemented) | Taking the top discard instead of drawing from the pile, after opening and meeting the threshold. | Must meld the taken card same turn; top card only. |
| Rising threshold (implemented) | The highest opening total placed so far becomes the discard-pickup minimum for everyone. | Updated when a player first opens. |
| Zal3a (implemented) | +50 penalty to the player whose discard let the winner close. | Attributed via `discardPickupSourcePlayerId`. |
| B'tafdhil (implemented) | +100 penalty per leftover closer joker handed to an opponent. | Default target: next clockwise player. |
| Kabout / Kbabet (implemented) | Score grouping unit: 1 kabout = 50, 4 kbabet = 200. | Display/accounting only; no separate bonus. |
| Table meld (implemented) | A combination currently on the public table. | Cards may be added (own/opponent) after opening; no rearrange/split. |
| Game view | Player-specific projection of authoritative state. | Own hand only; excludes opponent hands and draw order. |
