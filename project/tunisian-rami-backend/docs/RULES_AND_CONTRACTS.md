# Backend Rules & Contracts (Phase 2 Draft)

This backend owns rules/state. Any rule-dependent behavior requires confirmation in `../../../docs/rules/TUNISIAN_RAMI_RULES_SPEC.md`.

## Domain boundaries
- **Authoritative**: identity/session, rooms, game lifecycle, deck/shuffle/deal, turn validation, combination/rules validation, scoring, persistence, events, reconnection.
- **Frontend**: rendering/input only; never trusted for legality.

## Terminology
Use glossary: `../../../docs/rules/GLOSSARY.md`. Prefer `Game` for runtime entity, `Round` for deal-to-completion, `CardInstance` for physical card.

## Card identity
- Unique `cardInstanceId` per physical card.
- Two decks: `deckId` A (blue back) / B (red back).
- Same face may exist twice (distinct instances).
- Joker is explicit (`suit='joker', rank='JOKER', joker=true`).

## State/privacy
- Server state includes hands, draw order, table melds, scores, turn/status, `stateVersion`.
- Player view includes only own hand + public info; never opponents' hidden cards or draw order.
- See `../../../docs/rules/GAME_STATE_MODEL.md`.

## Transitions (draft)
`waiting_for_players -> ready_to_start -> dealing -> in_progress -> round_complete -> (dealing|game_complete)`, plus `cancelled` policy TBD.

## Contract direction (Phase 5 detail later)
- REST under `/api`.
- Socket events must describe logical game actions/state changes, renderer-independent.
- Every accepted mutation increments `stateVersion`; stale/duplicate actions must be rejected/deduped as designed.
