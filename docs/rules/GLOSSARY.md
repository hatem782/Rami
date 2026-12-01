# Tunisian Rami — Domain Glossary

Use these terms consistently in backend code, docs, and API contracts.

| Term | Definition | Notes |
|---|---|---|
| Player | A participant in a room/game, identified by server-issued identity/session. | Display name is not authentication. |
| Room | Lobby container where players gather before/after a game; has code/link, host, capacity, lifecycle. | |
| Match / Game | A complete game session that may contain one or more rounds (depending on confirmed rules). | Use one term consistently in code; prefer `Game` for runtime, `Match` only if rules require. |
| Round | A deal-to-completion segment producing scores/results. | |
| Turn | The active player's allowed action window. | Exact actions depend on confirmed rules. |
| Deck | The full configured physical card set used for a game (2 standard decks + confirmed jokers). | |
| Card Instance | A unique physical card with stable `cardInstanceId`, even if face is identical to another copy. | Two decks => duplicate faces, distinct instances. |
| Hand | Cards currently held privately by a player. | Never exposed to opponents. |
| Draw Pile | Face-down pile players draw from (if rules allow). | Server-only order. |
| Discard Pile | Face-up discard area (exact semantics TBD by rules). | Public visibility per rules. |
| Combination / Meld | Valid set of cards placed on table: sequence or group. | |
| Sequence / Run | Rank-ordered combination; exact suit/Ace/joker rules TBD. | |
| Group / Set | Same-rank combination; exact suit/size/joker rules TBD. | |
| Joker | Special card that can substitute per confirmed rules. | Behavior TBD. |
| Table Meld | A combination currently on the public table. | May be affected by add/rearrange rules if confirmed. |
| Game View | Player-specific projection of authoritative state. | Includes own hand; excludes opponents' hidden cards and draw order. |
