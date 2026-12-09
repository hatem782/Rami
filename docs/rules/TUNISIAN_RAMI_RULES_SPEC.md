# Tunisian Rami — Authoritative Rules Specification (Confirmed Draft)

**Status:** Partially confirmed by owner (2026-12-01 session). R-01..R-21 answered; any remaining ambiguity marked OPEN/CLARIFY.  
**Rule:** Unconfirmed details are not implementation assumptions.

## Confirmed Baseline
- Tunisian Rami (local variant intended; not generic Rummy).
- 2 standard 52-card decks + 4 jokers = **108 physical cards**.
- Deck A = blue back, Deck B = red back (visual/physical identity only).
- Sequences and groups/sets; cards placed on table; objective to get rid of cards.
- Turn-based multiplayer; backend authoritative.

## Decisions

| ID | Rule | Status | Decision |
|---|---|---|---|
| R-01 | Players per table | CONFIRMED | Min 2, max 7. |
| R-02 | Decks | CONFIRMED | 2 standard decks. |
| R-03 | Jokers / total cards | CONFIRMED | 4 jokers total; 52*2+4=108 cards. |
| R-04 | Cards dealt | CONFIRMED | Dealer gets 15; others 14. Dealer discards 1 to start round; then round starts. |
| R-05 | Starting player / dealer | CONFIRMED | First dealer random. Play/turn proceeds clockwise by player position. Next round dealer is next clockwise player. |
| R-06 | Draw options | CONFIRMED | Normal draw from draw pile. Discard-pile draw allowed only after player reaches man3a/safe value (game option 51 default, 71). Always top discard only, 1 card. If taking from discard, must meld it immediately and may continue playing unless all cards melded. **Rising threshold (owner):** if a player places a higher total value, that becomes the minimum discard-pickup threshold for everyone. |
| R-07 | Discard to end turn | CONFIRMED | Each turn: must draw one card and discard one card until finishing all cards. |
| R-08 | Valid sequence | CONFIRMED | Same suit, consecutive, min 3. A-2-3 and J-Q-K-A valid. K-A-2/wrap invalid. No repeated rank. Joker can fill gap; joker position in sequence chosen. Each meld >=2 natural cards and max 1 joker. |
| R-09 | Valid group/set | CONFIRMED | Same rank, 3 or 4 cards. One suit per card in group (no duplicate suits even with 2 decks). Max 1 joker, >=2 natural cards. |
| R-10 | Opening / first meld | CONFIRMED | Opening minimum = man3a option (51 default, 71). Initial melds laid in one turn must total >= man3a. Opening card values: A=10, J/Q/K=10, 2–10 face value. |
| R-11 | Joker usage | CONFIRMED | Substitutes in sequence/group; max 1 joker per meld; >=2 natural; sequence position chosen; 50 penalty if left in hand at round end (9hiwa-style penalty rule referenced) BUT R-17 overrides hand scoring values — CLARIFY interaction. Cannot discard joker while holding any natural card. |
| R-12 | Joker replacement | CONFIRMED | Joker in group replaceable by player with matching natural card; taker may keep/meld now/later; cannot discard joker while holding natural card. Sequence joker replaceable by exact represented card (owner confirmed yes). |
| R-13 | Add to table combinations | CONFIRMED | After opening, player may add cards to any table meld (own or opponents) on their turn, provided resulting melds remain valid. |
| R-14 | Rearrange table combinations | CONFIRMED | Table rearrangement/split/recombine not allowed for now. Hand rearrangement is allowed locally (UI only until submitted). |
| R-15 | Draw pile empty | CONFIRMED | Keep top 6 discard cards on discard pile; take remaining discard cards, shuffle, place as new draw pile. |
| R-16 | Round end / going out | CONFIRMED | First player who melds all cards on table and discards the final extra card to discard pile wins round and round ends. Other players' points are minus/penalty based on cards left in hand (see R-17). CLARIFY: 9hiwa requires a natural terss before closing — owner did not explicitly confirm/deny; confirm if required. |
| R-17 | Scoring | CONFIRMED (with override) | Hand penalty values: Joker=10, A=10, J=10, Q=10, K=10, 10=10, 2–9 = face value. 1 kabout = 50 pts; 4 kbabet = 200 pts. Scores accumulate each round. 9hiwa-style rules apply unless overridden: zal3a (+50 to player whose discard allowed immediate close) = CONFIRMED by "yes as in 9hiwa"; b'tafdhil/joker distribution = CLARIFY with new joker value; not-opened penalty (100 in 9hiwa) = CLARIFY. |
| R-18 | Overall game end | CONFIRMED | Overall game ends after a fixed number of rounds configured before starting game (like man3a). Lowest total score wins. If 2 players tie for lowest, both considered winners. CLARIFY: 3+ tie? "both" stated for 2. |
| R-19 | Turn direction | CONFIRMED | Clockwise (covered by R-05). |
| R-20 | Exact going-out condition | CONFIRMED | Meld/place all cards and discard final card to discard pile (R-16). Natural terss is **NOT** required to close (owner decision, overrides 9hiwa). |
| R-21 | Discard pickup restrictions | CONFIRMED | Only after man3a reached; top card only; one card; must meld immediately in same turn (and must satisfy opening if not opened). If not valid, return it and draw from draw pile instead (9hiwa rule, owner confirmed). |

## Remaining clarifications to resolve before Phase 3

1. ~~**R-06 rising threshold**~~ RESOLVED: higher placed total becomes discard-pickup minimum for everyone. (Exact trigger/value basis still to encode carefully during implementation.)
2. ~~**R-16/R-20 natural terss**~~ RESOLVED: not required to close.
3. **R-17 not-opened penalty**: 9hiwa gives 100 direct penalty if player never opened. Keep 100, or change given new card values?
4. **R-17 b'tafdhil with Joker=10**: 9hiwa gives +100 per joker left in closer hand distributed to opponents. With joker hand value now 10, do you still apply b'tafdhil +100, or change/remove it?
5. **R-18 tie**: if 3+ players tie for lowest, all tied-lowest winners?
6. **R-11/R-17 joker penalty interaction**: 9hiwa says joker left in hand = 50 penalty; you set joker = 10. Is joker in hand 10 or 50?
