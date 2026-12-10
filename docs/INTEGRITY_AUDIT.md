# Tunisian Rami — Integrity Audit

**Date:** 2026-12-09
**Scope:** entire workspace — backend (`project/tunisian-rami-backend`), frontend (`project/tunisian-rami-frontend`), rules spec, API/realtime contract, env/config, card assets, and docs.
**Method:** static cross-check of spec ↔ engine ↔ contract ↔ client types, plus build/lint/test runs for both apps and a live REST + Socket.IO smoke test (2 clients, dealer discard + draw).

This document records (a) what is consistent, (b) defects found and fixed during the audit, and (c) known gaps that remain open. It is the authoritative "state of the union" snapshot; per-phase history stays in `docs/documented_implementation/`.

---

## 1. Verification results

| Check | Command | Result |
|---|---|---|
| Backend build | `npm run build` (nest) | PASS |
| Backend lint | `npm run lint` (eslint) | PASS |
| Backend tests | `npx jest --runInBand` | **62 passed / 8 suites** (was 60; +2 regression tests) |
| Frontend lint | `npm run lint` (oxlint) | PASS (0 warnings) |
| Frontend build | `npm run build` (`tsc -b && vite build`) | PASS |
| REST smoke | live server, 2 guests | health, guest, roam create/join/ready/start, game view — PASS |
| Socket smoke | live server, 2 clients | room join, start, dealer discard, turn pass, draw, action rejection — PASS |
| Dealer-auth regression | live server, 2 clients | non-dealer `game:dealer_discard` → `not_dealer`; dealer succeeds — PASS |

Backend boots without a generated Prisma client or reachable DB (warns, uses in-memory stores). See §7.

---

## 2. Rules conformance (R-01 … R-21)

Legend: ✅ conforms as implemented · ⚠ conforms with an open interpretation/gap noted · ❌ not implemented.

| Rule | Where | Status | Notes |
|---|---|---|---|
| R-01 players 2–7 | `GameEngine.create` (MIN/MAX), `RoomsService.normalizeConfig` | ✅ | both layers enforce |
| R-02 two decks | `deck.ts` `DECKS_PER_GAME=2` | ✅ | |
| R-03 4 jokers / 108 cards | `deck.ts` `JOKERS_PER_GAME=4`, `expectedDeckSize` | ✅ | deck spec asserts 108 + unique ids |
| R-04 dealer 15, others 14, dealer discards 1 | `DEALER_CARD_COUNT`, `dealRound`, `dealerDiscard` | ✅ | |
| R-05 random first dealer, clockwise, next dealer clockwise | `create` (random dealer), `nextPlayerId`, `nextRound` | ⚠ | dealer rotation on `nextRound` has no unit test |
| R-06 draw pile; discard pickup after opening + threshold; rising threshold | `drawFromDiscard`, `canPickFromDiscard`, `layoutMelds`, `discardThreshold` | ⚠ | rising threshold updates only when a player first opens (highest opening total wins); add-to-meld growth does not raise it. Pickup-fallback (R-21) missing — see F-05. |
| R-07 draw 1 + discard 1 per turn | `drawFromPile` → `may_meld` → `discard` | ✅ | |
| R-08 sequences | `meld-validation.ts` `validateSequence` | ✅ | same suit, ≥3, A low/high, wrap rejected, no dup rank, ≤1 joker, ≥2 naturals, joker position |
| R-09 groups | `validateGroup` | ✅ | 3–4, distinct suits, ≤1 joker, ≥2 naturals |
| R-10 opening / man3a 51 or 71 | `layoutMelds`, `RoomsService.normalizeConfig`, `cardValue` | ✅ | joker counted as 10 in opening totals (interpretation) |
| R-11 joker use | `validateSequence`/`validateGroup`, `discard`, `dealerDiscard` | ✅ | joker=10; cannot discard joker while holding a natural |
| R-12 joker replacement (group + sequence) | `replaceMeldJoker` | ⚠ | implemented generically and re-validated; **no unit test** |
| R-13 add to any table meld after opening | `addToMeld` (no owner restriction) | ✅ | **no unit test** |
| R-14 no table rearrange | (no rearrange API; hand order is client-only) | ✅ | by absence |
| R-15 draw pile empty → keep top 6, reshuffle rest | `ensureDrawPile` (`DISCARD_KEEP_TOP=6`) | ✅ | **no unit test** |
| R-16 round ends on final discard with no natural cards left | `discard` → `finishRound` | ✅ | tested (incl. leftover jokers) |
| R-17 scoring | `scoring.ts` + tests | ✅ | joker/A/J/Q/K/10=10, 2–9 face; not-opened 100; zal3a +50; b'tafdhil +100/joker; kabout grouping (50/200) |
| R-18 fixed rounds, lowest wins, all tied winners | `totalRounds`, `finishRound` (`winnerPlayerIds` = all min) | ⚠ | tie case has no unit test |
| R-19 clockwise only | `nextPlayerId` | ✅ | |
| R-20 no natural terss required | `discard` (`remainingNaturals.length === 0`) | ✅ | |
| R-21 discard-pickup restrictions + fallback | `drawFromDiscard`, `mustMeldCardId`, `discard` guard | ⚠ | top/1/immediate-meld/opening enforced; **"return card and draw from pile instead" fallback not implemented** (F-05) |

---

## 3. Contract & type alignment

- **REST:** controllers (`players`, `rooms`, `games`) match `docs/api/API_AND_REALTIME_CONTRACT.md`. `POST /api/rooms/:roomId/start` was returning the internal `Room`; **fixed** to return `{ room: RoomView, view: PlayerGameView }` (F-FIX-4).
- **Socket client → server events:** `room:join|leave|ready|start`, `game:state|dealer_discard|draw|lay_melds|add_to_meld|replace_joker|discard|next_round` all exist in `realtime.gateway.ts`; payload field names match the frontend emitters in `App.tsx` (verified at runtime).
- **Socket server → client events:** `session:ready`, `room:updated`, `game:started`, `game:view`, `action:rejected`, `pong` — all emitted as documented.
- **`PlayerGameView`:** backend `domain/types.ts`, frontend `types/game.ts`, and the contract doc are field-for-field identical, including `dealerDiscardDone` and `winnerPlayerIds` (the doc was missing the latter two and has been updated).
- **`RoomView` / `Meld` / `MeldInput` / `CardInstance`:** backend and frontend shapes match.
- **State sync:** every mutation calls `touch()` → `stateVersion++`; `expectedVersion` mismatch → `stale_state`; per-player resync via `game:state`.
- **Auth:** guest token in `x-guest-token` (HTTP) and `auth.token` (Socket); `isPlayerInGame` gates all game actions; per-player `player:<id>` socket rooms prevent view leakage.

---

## 4. Defects found and fixed in this audit

| ID | Severity | Defect | Fix |
|---|---|---|---|
| F-FIX-1 | **High (security)** | `game:dealer_discard` did not verify the caller was the dealer. Card ids are deterministic (`A-hearts-5`), so any in-game opponent could force or probe the dealer's discard and learn hidden cards. | `GameEngine.dealerDiscard(playerId, cardInstanceId)` now rejects `not_dealer`; gateway passes the authenticated `playerId`. Regression tests added. |
| F-FIX-2 | Medium (rule) | Dealer could discard a joker while holding naturals (R-11). | `dealerDiscard` rejects `cannot_discard_joker_with_natural`. Regression test added. |
| F-FIX-3 | Low (contract) | `GameService.requireEngine` threw a plain `Error`, surfacing as generic `action_failed` instead of `game_not_found`. | Now throws `GameRuleError('game_not_found')`. |
| F-FIX-4 | Low (contract) | `POST /api/rooms/:roomId/start` returned the internal `Room` (with `createdAt`/`updatedAt`, no `invitationPath`), contradicting the documented `RoomView`. | Controller now returns `{ room: toView(room), view }`. |
| F-FIX-5 | Low (config) | Socket.IO CORS was fixed from `process.env.WEB_ORIGIN` at decorator/import time (before `.env` load) and supported only one origin. | Added `ConfiguredSocketIoAdapter` using `ConfigService`, and a `CORS_ORIGINS` comma-separated allowlist shared with HTTP CORS (`resolveCorsOrigins`). Production/local origins can coexist. |
| F-FIX-6 | Medium (UX) | Invite links were generated but never parsed; the URL kept `?join=<code>` and the player landed on an empty lobby. Backend and frontend formats also disagreed. | `src/utils/invite.ts` parses `?join=` (also `room`/`code`) and `/join/:code`; App auto-resumes a stored session or auto-joins right after name entry, then cleans the URL. `invitationPath` unified to `/?join=<code>`. |

Post-fix verification: backend build + lint PASS, **62 tests PASS**, live socket smoke confirms both rejection and success paths.

---

## 5. Open gaps / known limitations (not fixed here)

| ID | Severity | Gap | Impact / suggested follow-up |
|---|---|---|---|
| F-05 | **Medium (rules)** | R-21 fallback: after taking the discard, if the card cannot be melded, there is no "return it and draw from the pile instead" action. The player is stuck in `may_meld` with `must_meld_discard_draw`. | Add engine action `returnDiscardAndDraw` + socket event + UI button; set `expectedVersion`. |
| F-06 | Medium (presence) | `PlayerState.connected` is set `true` at deal time and never updated; room disconnect only updates `RoomPlayerView.connected`. | Game views show opponents permanently "online". Sync room presence into the engine on connect/disconnect and rebroadcast `game:view`. |
| F-07 | Medium (UX) | Room socket handlers (`room:join/ready/start`) throw on failure instead of acking/`action:rejected`. Frontend starts the game over socket only, so a failed start (e.g. `players_not_ready`) is silent. | Wrap room handlers to emit `action:rejected { action, code, message }` (or return `{ ok:false }` and consume the ack). |
| F-08 | Medium (UX) | ~~Invite links generated but never parsed; formats disagreed.~~ **Fixed as F-FIX-6**: `?join=` and `/join/:code` are parsed, auto-join runs after session/name entry, URL is cleaned; `invitationPath` now `/?join=<code>`. | — |
| F-09 | Low (lifecycle) | `Room.status` never becomes `finished` when the game reaches `game_complete`; `leaveRoom` is blocked while `in_progress`, and the frontend "Leave" only clears local state. | Add game→room completion callback; define in-game leave/forfeit policy. |
| F-10 | Low (contract) | `game:next_round` is allowed to any player in the game (documented follow-up), and `room:start` failures aside, round advance is not host-gated. | Gate on status/host if desired; engine already guards `round_not_complete`. |
| F-11 | Low (data) | `PlayerGameView` does not expose `lastRoundResult` / per-category penalties; results UI shows only cumulative scores + `winnerPlayerIds`. | Add a public-safe round summary if the results screen needs zal3a/b'tafdhil detail. |
| F-12 | Low (test) | No unit tests for `nextRound` dealer rotation, `addToMeld`, `replaceMeldJoker`, R-15 reshuffle, cross-player rising threshold, R-18 tie winners, sequence-joker replacement. | Add focused engine specs. |
| F-13 | Low (frontend) | No frontend test runner/script; only lint + build. | Add Vitest/RTL when UI logic stabilizes. |
| F-14 | Low (config) | ~~`RealtimeGateway` decorator reads `process.env.WEB_ORIGIN` at import time~~ **Fixed as F-FIX-5**: socket CORS now comes from `ConfigService` and supports `CORS_ORIGINS`. | — |
| F-15 | Low (housekeeping) | Unused leftovers: `frontend/src/types/health.ts`, `httpClient.apiGet`, template assets (`react.svg`, `vite.svg`, `hero.png`); `index.html` title is still `tunisian-rami-frontend`. | Remove/replace before release. |
| F-16 | Info | Prisma schema has **no models**, so `prisma generate` fails; persistence is deferred and all stores are in-memory (reset on restart). | Add models + migration and implement persistence in a later phase. |

---

## 6. Privacy review

- Opponent hands are never serialized; only `handCount`, `hasOpened`, `score`, `connected` are sent.
- Draw-pile **order** is never sent — only `drawPileCount`; discard exposes only `discardPileTop` + count (stricter than the spec requires).
- Session tokens are never included in room/game views; `session:ready` returns only `playerId`/`displayName`.
- `cardInstanceId`s are deterministic (`<deck>-<suit>-<rank>`, `<deck>-joker-<n>`). They are not secrets per se, but they enabled F-FIX-1; keep server-side authorization as the guard, not id opacity.

---

## 7. Config, env, and assets

- Ports: local dev frontend **5433**, backend **6543** (`vite.config.ts`, `.env`, `.env.example`); the code defaults (`PORT` 4001, Vite/HTTP client fallbacks) remain 4001/4000 only as fallbacks. Production hosts planned: `rami.hatem-bc-projects.space` (frontend:5433) and `rami-api.hatem-bc-projects.space` (backend:6543).
- `validateEnv` requires `DATABASE_URL` + `WEB_ORIGIN`; `.env` files are gitignored, only `.env.example` tracked (verified via `git ls-files`).
- `PrismaService` is lazy/non-fatal: if the client is ungenerated or the DB is unreachable it logs a warning and the app continues on in-memory stores.
- Card assets: `public/cards/` holds exactly **56** files — 52 faces + 2 jokers + 2 backs. `utils/cards.ts` maps `ace/jack/queen/king`, numeric ranks, `jokers/{black,red}` (deck A/B), `backs/{blue,red}`; all referenced paths exist.
- CORS (HTTP + Socket.IO) uses `CORS_ORIGINS` (comma-separated) or `WEB_ORIGIN` via `resolveCorsOrigins`; the socket adapter reads config at bootstrap (F-FIX-5). Origins must match browser scheme+host+port exactly.

---

## 8. Test coverage map (62 tests)

- `deck.spec` — 108/unique ids, two decks, shuffle invariants, determinism.
- `meld-validation.spec` — sequences (A low/high, wrap, suits, dup, gap, joker position/count), groups (size, suits, ranks, joker), meld-set totals.
- `scoring.spec` — card values, kabout count, winner/loser penalties, not-opened 100, zal3a, b'tafdhil.
- `game-engine.spec` — setup/limits, deal counts, dealer discard (**incl. new auth + joker regressions**), turn flow, opening min, going out (incl. jokers), discard-pickup threshold, privacy.
- `players.service.spec` — guest create/trim/reject/unique tokens.
- `rooms.service.spec` — host create, join/ready, duplicate, full, readiness/start, host-only start, host transfer, cancel, presence.
- `contract.spec` — documented view fields + privacy, action sequence mapping, out-of-turn rejection.

---

## 9. How to reproduce

```bash
# Backend
cd project/tunisian-rami-backend
npm run build && npm run lint && npx jest --runInBand

# Frontend
cd project/tunisian-rami-frontend
npm run lint && npm run build

# Backend boot without DB (in-memory), then REST/socket smoke
DATABASE_URL="postgresql://u:p@127.0.0.1:5999/x?connect_timeout=1" \
WEB_ORIGIN="http://localhost:4000" PORT=4001 node dist/main.js
# GET http://localhost:4001/api/health
```

---

## 10. Documentation index

- `docs/rules/TUNISIAN_RAMI_RULES_SPEC.md` — confirmed R-01…R-21.
- `docs/rules/GAME_STATE_MODEL.md` — as-implemented state/view shapes (refreshed).
- `docs/rules/GLOSSARY.md` — domain terms (refreshed).
- `docs/api/API_AND_REALTIME_CONTRACT.md` — REST + Socket.IO contract (refreshed).
- `docs/documented_implementation/phase-01…05-*.md` — per-phase history.
- `docs/documented_implementation/phase-06-frontend.md` — 2D frontend log.
- `docs/tasks.md` — full task plan (Phase 0–10).
