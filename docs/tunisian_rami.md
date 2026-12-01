from pathlib import Path
content = r"""# Tunisian Rami — Game Logic Specification

**Document purpose:** Define the rules engine and gameplay flow for the Tunisian Rami web game.

**Status:** Initial specification — requires confirmation against the exact local rules used by the intended players.

> **Important:** Tunisian Rami can have local or family variations. This document records only the details established so far and identifies the rules that must be confirmed before implementation. Do not silently treat the unresolved items as universal rules.

---

## 1. Game overview

Tunisian Rami is a multiplayer, turn-based card game. Players draw and play cards, form valid combinations, and aim to get rid of their cards according to the agreed rules.

The target digital experience is:

- Multiplayer games played in rooms.
- Public room discovery and private rooms.
- Room codes and shareable invitation links.
- A simple 2D interface for the first playable version.
- A server-authoritative game engine.
- A later 3D café/table presentation that does not change the rules engine.

The game engine must be independent of React, Three.js, Socket.IO, and the database.

## 2. Confirmed game details

The following details have been established in the project discussion:

- The intended game is the Tunisian version referred to by the user, not an arbitrary international Rummy variant.
- The deck setup uses **two standard decks**.
- **Jokers are included**.
- Players form **sequences** and **groups/sets**.
- Cards are placed and arranged on the table.
- Players aim to get rid of their cards.
- The first implementation should focus on correct game logic and a basic 2D interface. 3D visuals come later.

These points are the starting baseline, not a complete rulebook.

## 3. Rules that must be confirmed

The following values and behaviours have not yet been specified. They must be confirmed with the intended Tunisian rules before being hard-coded.

| Rule                       | Current status      | Required decision                                                   |
| -------------------------- | ------------------- | ------------------------------------------------------------------- |
| Number of players          | Not confirmed       | Minimum, maximum, and supported table sizes                         |
| Cards dealt to each player | Not confirmed       | Exact starting hand size                                            |
| Exact deck composition     | Partially confirmed | Number of jokers in each deck and total physical cards              |
| First player               | Not confirmed       | How the first turn is selected                                      |
| Turn order                 | Not confirmed       | Direction of play and whether it changes                            |
| Draw options               | Not confirmed       | Draw-pile only, discard-pile only, or either                        |
| Discard rule               | Not confirmed       | Whether a player must discard at the end of every turn              |
| First meld / opening       | Not confirmed       | Minimum points or other condition to lay down initially             |
| Valid sequences            | Partially confirmed | Suit requirement, minimum length, Ace behaviour                     |
| Valid groups / sets        | Partially confirmed | Rank requirement and allowed suit combinations                      |
| Joker substitution         | Partially confirmed | What a joker can represent and any restrictions                     |
| Joker replacement          | Not confirmed       | Whether a natural card can replace a joker already on the table     |
| Table manipulation         | Partially confirmed | Whether players may add to or rearrange existing combinations       |
| Going out                  | Partially confirmed | Exact final-play requirements and whether a final discard is needed |
| Scoring                    | Not confirmed       | Card values, penalties, bonuses, and score calculation              |
| Round / match structure    | Not confirmed       | One round or multiple rounds; match ending condition                |
| Special cases              | Not confirmed       | Empty draw pile, invalid move, abandoned player, and ties           |

### Rule confirmation checklist

Before the engine is considered complete, record an explicit answer for every row above. If a rule is optional or varies between groups, represent it as a named ruleset setting rather than burying it in code.

## 4. Card model and deck

### 4.1 Card identity

Every physical card must have a unique ID, even when two cards have the same face.

For example, the two decks contain separate physical copies of the same rank and suit. They must not share an ID.

Suggested conceptual card fields:

- `id`: unique physical-card identifier.
- `deckId`: which of the two decks the card belongs to.
- `suit`: one of the standard suits, or a joker marker.
- `rank`: the card rank, or a joker marker.

The exact rank representation and joker count must be fixed when the deck rules are confirmed.

### 4.2 Deck creation

The engine should:

1. Create the configured number of standard decks.
2. Add the configured number of jokers.
3. Assign a unique ID to every physical card.
4. Shuffle the complete collection using a server-side random source.
5. Deal the configured number of cards to each player.
6. Prepare the draw and discard areas according to the confirmed setup rules.

Do not create separate artwork files for duplicate decks. The UI can reuse the same card-face asset while the engine keeps physical cards distinct by ID.

### 4.3 Randomness

Shuffling and dealing must happen on the server. The client must never choose or submit the order of the deck.

For automated tests, allow an injected deterministic random source or a prearranged deck. Production games should use a suitable server-side random source.

## 5. Combinations on the table

The engine must represent table combinations as structured data, not as screenshots or UI positions.

### 5.1 Sequences

A sequence is a combination of cards that follows consecutive rank order, subject to the confirmed Tunisian rules.

The exact constraints still need confirmation:

- Whether all cards must have the same suit.
- Minimum and maximum sequence length, if any.
- Whether Ace can be low, high, or both.
- Whether a sequence may wrap around.
- How jokers may fill missing ranks.

### 5.2 Groups / sets

A group (or set) is a combination of cards of the same rank, subject to the confirmed rules.

The exact constraints still need confirmation:

- Minimum and maximum number of cards.
- Whether suits must be different.
- Whether duplicate suits are allowed because two decks are used.
- How jokers may be used.

### 5.3 Jokers

Jokers are part of the deck, but their precise behaviour is not yet confirmed.

The engine should be designed so joker rules are centralized in the ruleset and combination validator. Do not assume that a joker can represent any card in every situation until this is confirmed.

A table combination should preserve enough information to identify the card a joker represents, if the local rules require that.

### 5.4 Table manipulation

The discussion indicates that players arrange cards on the table. It does not yet establish exactly when or how players may rearrange combinations.

Once confirmed, model a manipulation as a proposed new table arrangement. The server validates the complete result before committing it. If the proposed arrangement is invalid, the original table state remains unchanged.

## 6. Turn and round lifecycle

The exact actions available in a turn depend on the rules still to be confirmed. The engine should nevertheless use an explicit state machine.

Suggested high-level lifecycle:

1. **Waiting for players** — the room is open and players may join.
2. **Ready to start** — the room meets the configured player requirement.
3. **Dealing** — the server creates and shuffles the deck, then deals cards.
4. **Turn active** — the current player may perform only the actions allowed by the rules.
5. **Move validation** — the server validates each submitted action.
6. **Turn completion** — the server applies the valid move and advances the turn as specified by the rules.
7. **Round finished** — the server detects the confirmed end condition and calculates scores.
8. **Next round or match finished** — determined by the configured match rules.

The exact order of drawing, laying down cards, manipulating table combinations, and discarding must be filled in after the local rules are confirmed.

## 7. Server-authoritative game engine

The backend is the authority for all game state and legal actions.

The client sends an **action request**, not a replacement game state. The server:

1. Identifies the player and room from the authenticated connection/session.
2. Checks that the room is in a state where the action is allowed.
3. Checks that it is that player's turn, when applicable.
4. Validates the requested action against the current state and ruleset.
5. Applies the action atomically if valid.
6. Advances the game state if required.
7. Sends each player only the information they are allowed to see.

The client must not be trusted to:

- Decide whether a move is legal.
- Choose cards from the draw pile.
- See another player's private hand.
- Set scores or declare a winner.
- Advance the turn.
- Decide that a round has ended.

### 7.1 Private and public state

Keep the internal authoritative state separate from the state sent to clients.

**Private server state** may include:

- The full deck order.
- Every player's complete hand.
- Internal random and scoring information.
- Any hidden information required to validate moves.

**Player-visible state** may include:

- The requesting player's own hand.
- Other players' card counts, not their hidden cards.
- Public table combinations.
- The visible discard pile and other public areas.
- Current player, turn status, and public scores.

Never broadcast the complete internal game state to all clients.

### 7.2 Atomic actions

An action must either be fully accepted and applied or rejected without partially changing the game.

For example, if a player submits a table rearrangement, validate the entire resulting arrangement before changing the authoritative state.

### 7.3 Idempotency and stale actions

Each action request should carry a unique action ID and the state version the client believes it is acting on.

The server should:

- Reject or safely ignore duplicate action IDs.
- Detect actions based on an outdated state version.
- Return the latest permitted state or a clear error.
- Avoid applying the same move twice after reconnects or network retries.

## 8. Multiplayer rooms and joining

Rooms are separate from the card rules engine.

A room should contain:

- A unique internal room ID.
- A public/private setting.
- An optional human-readable join code.
- A list of players and their connection status.
- A room lifecycle status.
- The selected ruleset.
- The game state once a match starts.

### 8.1 Private invitations

A private room can have:

- A short join code.
- A shareable URL that identifies the room.
- A server-side check that the room exists and can still be joined.

A room code is an invitation mechanism, not proof that a player is allowed to perform game actions. The server must still validate membership and room status.

### 8.2 Guest players

Guest access can reduce friction. A guest should receive a server-issued session/player identity. Do not rely on a nickname alone as authentication.

### 8.3 Disconnect and reconnect

A temporary disconnect should not automatically destroy a player's game.

The server should maintain the player's seat and game state for a configurable grace period. On reconnect, verify the player's session and restore only the state they are permitted to see.

The grace period, behaviour when it expires, and whether a disconnected player's turn can time out are rules/product decisions still to be made.

## 9. Suggested action/event contract

Use typed, versioned messages between the frontend and backend. The names below are examples, not a final API contract.

### Client-to-server requests

- `room:create`
- `room:join`
- `room:leave`
- `game:ready`
- `game:action`
- `game:reconnect`

A `game:action` should describe one requested action, such as drawing, discarding, laying down a combination, or manipulating the table. Only implement action types that the confirmed rules permit.

### Server-to-client updates

- `room:updated`
- `room:player-joined`
- `room:player-left`
- `game:started`
- `game:state`
- `game:action-accepted`
- `game:action-rejected`
- `game:turn-changed`
- `game:round-finished`
- `game:match-finished`
- `game:player-disconnected`
- `game:player-reconnected`

The server should send tailored game-state views to each player so private hands remain private.

## 10. Suggested TypeScript package structure

Keep the rules engine independent of the web framework and rendering layer.

```text
tunisian-rami/
├── apps/
│   ├── web/                    # Vite + React, initially 2D
│   └── server/                 # NestJS + Socket.IO
│
└── packages/
    ├── game-engine/            # Pure rules and state transitions
    ├── shared-types/           # Typed actions and public state
    └── rulesets/               # Confirmed Tunisian rule configurations
```

Possible game-engine modules:

```text
game-engine/
├── cards/
│   ├── create-deck.ts
│   └── shuffle.ts
├── combinations/
│   ├── validate-sequence.ts
│   ├── validate-group.ts
│   └── validate-joker.ts
├── game/
│   ├── create-game.ts
│   ├── deal-cards.ts
│   ├── apply-action.ts
│   ├── advance-turn.ts
│   ├── detect-round-end.ts
│   └── calculate-score.ts
├── state/
│   ├── game-state.ts
│   └── player-state.ts
└── index.ts
```

These filenames are a suggested organization. Keep modules small and make rule decisions explicit.

## 11. Testing strategy

The rules engine should have automated tests before the 3D work begins.

### 11.1 Deck tests

- The configured number of cards is created.
- Every physical card ID is unique.
- The configured number of jokers is present.
- Dealing does not duplicate or lose cards.

### 11.2 Combination tests

- Valid sequences are accepted.
- Invalid sequences are rejected.
- Valid groups are accepted.
- Invalid groups are rejected.
- Joker cases match the confirmed rules.
- Duplicate physical cards from separate decks are handled correctly.

### 11.3 Turn and action tests

- Only the current player can act.
- Actions outside the current phase are rejected.
- A card cannot be used twice in the same move.
- Invalid actions do not mutate the state.
- Turn advancement follows the confirmed rules.

### 11.4 Multiplayer and privacy tests

- Players in the same room receive consistent public updates.
- Players cannot join a full or closed room.
- A player cannot act for another player.
- A player cannot inspect another player's hand.
- Repeated action IDs do not apply a move twice.
- Reconnection restores the correct player view.

### 11.5 Complete-game tests

Create deterministic scenarios that play through a complete round, including the confirmed scoring and ending rules.

## 12. Development milestones

### Milestone 1 — Confirm the rulebook

Write down the exact local rules, including all unresolved items in Section 3. Agree on example situations and expected outcomes.

### Milestone 2 — Implement the pure game engine

Build deck creation, dealing, combination validation, turn transitions, scoring, and round completion. Test these without a UI or network.

### Milestone 3 — Build a basic 2D playable interface

Display the table, players, cards, and legal actions. Keep visuals simple; the UI should render server state rather than implement its own independent rules.

### Milestone 4 — Add online rooms and Socket.IO

Implement room creation, joining, invitations, guest sessions, authoritative actions, private state views, and reconnection.

### Milestone 5 — Complete end-to-end multiplayer testing

Test complete rounds with multiple browser sessions and unreliable connections. Fix synchronization, privacy, and rule-validation issues.

### Milestone 6 — Add the Tunisian café presentation

Only after the game is stable, introduce the 3D table, tapis, cards, espresso glasses, shisha, lighting, and other decorative elements. The 3D layer must remain a presentation layer and must not own game rules.

---

## 13. First decisions needed from the game owner

The first implementation should not guess these rules. Confirm them with the person or group whose Tunisian Rami variant the game is intended to reproduce:

1. How many players can sit at one table?
2. How many cards does each player receive at the start?
3. Exactly how many jokers are used with the two decks?
4. What does a player do at the beginning and end of a turn?
5. What makes a sequence valid?
6. What makes a group/set valid?
7. What is required for the first lay-down, if there is one?
8. How exactly can jokers be used or replaced?
9. Can players add to or rearrange combinations already on the table?
10. What must happen to finish a round?
11. How are points calculated, and how does the match end?

## 14. Core design principle

**One rules engine, one authoritative game state, multiple presentation layers.**

The TypeScript game engine defines what the game is. NestJS and Socket.IO coordinate players and enforce that engine online. The 2D React interface first, and the 3D café environment later, display the same game state and submit player actions.

This separation keeps the project testable, makes AI-assisted implementation more manageable, and allows the visual design to evolve without rewriting the Tunisian Rami rules.
"""
path = Path("/mnt/data/Tunisian_Rami_Logic.md")
path.write_text(content, encoding="utf-8")
print(f"Created: {path} ({path.stat().st_size:,} bytes)")
