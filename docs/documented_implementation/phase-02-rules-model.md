# Phase 2 — Rules Confirmation & Game Model (documentation/modeling)

**Date:** 2026-12-01  
**Scope:** Tasks 2.1–2.6 as specification/model artifacts. **No rule-dependent gameplay implemented.**

## Delivered
- `docs/rules/TUNISIAN_RAMI_RULES_SPEC.md` — authoritative draft spec, confirmed baseline, R-01..R-22 open questions; all unconfirmed rules explicitly marked TBD/blocking.
- `docs/rules/GLOSSARY.md` — consistent domain terminology (Player/Room/Game/Round/Turn/CardInstance/Meld/etc.).
- `docs/rules/GAME_STATE_MODEL.md` — server state shape, card identity, player-specific view, privacy hard requirements, draft transitions.
- `project/tunisian-rami-backend/docs/RULES_AND_CONTRACTS.md` — backend boundary/contract direction summary.

## Key model decisions (safe, non-rule-dependent)
- **CardInstance** has unique `cardInstanceId`; `deckId` A/B (blue/red) for physical identity only.
- **stateVersion** required on authoritative state for sync/dedup.
- **PlayerGameView** is server-computed projection; no opponent hands, no draw order.
- Rule-dependent semantics (meld validity, draw/discard, opening, joker, rearrange, scoring, end conditions) remain OPEN.

## Blockers for Phase 3 implementation
All R-01..R-21 gameplay rules need owner confirmation. R-22 (deck back colors) recorded as project decision. Before coding any rule behavior, mark rule CONFIRMED and reference its ID in tests.
