# Tunisian Rami — Authoritative Rules Specification (Draft / Confirmation Required)

**Status:** DRAFT - BLOCKING for rule-dependent implementation.  
**Rule:** Any unconfirmed rule is an explicit open question, **not** an implementation assumption.

## Confirmed Baseline (from project owner discussions)
- Game: Tunisian Rami (specific local variant intended; not generic Rummy).
- Two standard 52-card decks.
- Jokers included.
- Players form **sequences** and **groups/sets**.
- Players place/arrange combinations on the table.
- Objective: get rid of cards according to agreed rules.
- Turn-based multiplayer; backend authoritative.

## Open Questions (MUST be answered before implementing rule-dependent behavior)

| ID | Question | Status | Decision | Notes |
|---|---|---|---|---|
| R-01 | How many players can participate? (min/max) | OPEN | TBD | |
| R-02 | How many standard decks are used? | Baseline confirmed | 2 decks | Confirm exact physical composition |
| R-03 | How many jokers are included? | OPEN | TBD | Conventional 2x54 => 4 jokers total, but NOT confirmed |
| R-04 | How many cards are dealt to each player? | OPEN | TBD | |
| R-05 | Who starts the game, and how is starting player selected? | OPEN | TBD | |
| R-06 | What are the draw options on a turn? | OPEN | TBD | Draw pile only / discard pile / either; constraints? |
| R-07 | Must a player discard to finish a turn? | OPEN | TBD | |
| R-08 | What constitutes a valid sequence? | OPEN | TBD | Same suit? min length? Ace low/high/both? wrap-around? joker fill? |
| R-09 | What constitutes a valid group? | OPEN | TBD | Same rank; min/max size; suit uniqueness; duplicates from 2 decks allowed? |
| R-10 | Is there a minimum opening value or opening condition? | OPEN | TBD | Points/combination requirement? |
| R-11 | How can jokers be used? | OPEN | TBD | Substitute any card? restrictions? value in hand? |
| R-12 | Can a joker be replaced, and under what conditions? | OPEN | TBD | Immediate replacement by natural card? who can replace? |
| R-13 | Can players add cards to combinations already on the table? | OPEN | TBD | Own only / any? after opening? |
| R-14 | Can players rearrange table combinations? | OPEN | TBD | Must leave all valid; same turn only? |
| R-15 | What happens when the draw pile is empty? | OPEN | TBD | Reshuffle discard? end round? block draw? |
| R-16 | What ends a round? | OPEN | TBD | Player goes out; draw pile exhausted; other? |
| R-17 | How are points calculated? | OPEN | TBD | Card values, joker penalty, winner bonus, loser penalties |
| R-18 | How does the overall game end? | OPEN | TBD | Single round, target score, fixed rounds, elimination? |
| R-19 | Turn order/direction? | OPEN | TBD | Clockwise/counterclockwise; fixed? |
| R-20 | Exact going-out condition? | OPEN | TBD | Must discard last card? can go out by melding all? |
| R-21 | Discard pickup restrictions? | OPEN | TBD | Can take any discard? must meld immediately? take multiple? |
| R-22 | Deck back identity | Project decision | Deck A = blue, Deck B = red | Visual/physical identity only; no gameplay effect |

## Implementation Rule
- Before coding any rule-dependent behavior, the corresponding R-xx item must be marked **CONFIRMED** with owner decision.
- If a rule varies, model as explicit ruleset option (named variant), never hidden branch logic.
- Tests for rule-dependent behavior must reference the confirmed rule ID.
