# Phase 6 — Playable 2D Frontend (Implementation Log)

Status: **functional 2D client implemented** — entry → lobby → waiting room → game table → results, wired to the existing REST + Socket.IO contract. Lint and production build pass; live 2-client REST + socket flow verified. See `docs/INTEGRITY_AUDIT.md` for the full cross-cutting audit.

## Visual direction (Task 6.1)

Tunisian café palette: dark green/teal felt (`felt`, `felt-dark`) with cream (`cream`) text and amber (`amber-*`) accents. Depth via inset felt panel, cream borders, and a soft radial light behind the table. Tailwind tokens live in `tailwind.config.js`; the body background is set in `src/index.css`.

## Screens & flow (Tasks 6.2–6.6, 6.15)

`App.tsx` is a small state machine over `session → room → gameView`:

1. **Entry** — display name; creates/restores a guest session. Stored token in `localStorage` with "Continue as …" and "Use a different name".
2. **Lobby** — connection status; create room (rounds + opening 51/71) or join by 6-char code.
3. **Waiting room** — room code, host crown, per-player ready/online state, copy-invite, ready toggle (non-host), start (host, enabled only when min players + all non-host ready).
4. **Game table** — opponents strip, draw pile (count), discard top, public table melds, private hand, and state-driven action controls.
5. **Results overlay** — cumulative scores, lowest highlighted, `winnerPlayerIds` starred; "Next round" on `round_complete`.

## Card rendering (Tasks 6.7–6.10)

- Copied the supplied art to `public/cards/` (**56 files**: 52 faces + 2 jokers + 2 backs).
- `src/utils/cards.ts` maps faces (`ace/2…10/jack/queen/king`), suit, jokers (deck A=black, B=red), and backs (A=blue, B=red).
- `components/CardView.tsx` — `CardFace` (selected/disabled/onClick, `aria-pressed`, keyboard-accessible `<button>`) and `CardBack`.
- `components/MeldView.tsx` — compact table meld, selectable for add/replace.
- The hand is local-order only; nothing about arrangement is sent until an action is submitted.

## Actions wired (Tasks 6.11–6.14)

All controls are shown from `allowedActions` **and** re-validated server-side:

| UI control | Socket event |
|---|---|
| Discard to start round (dealer) | `game:dealer_discard` |
| Draw from pile / Take discard | `game:draw` (`source`) |
| Stage meld(s) → Lay staged melds | `game:lay_melds` (`MeldInput[]`) |
| Add to selected table meld | `game:add_to_meld` |
| Replace joker | `game:replace_joker` |
| Discard | `game:discard` |
| Next round | `game:next_round` |
| Sync | `game:state` |

Staged melds are held client-side (with sequence joker rank picker) and only submitted on "Lay". Rejections surface via `action:rejected` into an inline error banner; a failed action never mutates local game state (server view is authoritative).

## Realtime wiring (Task 6.13)

`services/socket.ts` is a singleton with token auth (`auth.token`), `setSocketToken`, connect/disconnect helpers. `App.tsx` subscribes to `connect`, `disconnect`, `room:updated`, `game:started`, `game:view`, `action:rejected`; private views drive the table, room broadcasts drive presence/readiness.

## Files added/changed

- `src/App.tsx` — orchestration, session persistence, socket listeners, action emits.
- `src/pages/EntryPage.tsx`, `LobbyPage.tsx`, `RoomPage.tsx`, `GamePage.tsx`.
- `src/components/CardView.tsx`, `MeldView.tsx`.
- `src/services/api.ts` (REST with `x-guest-token`), `socket.ts` (token auth), reused `httpClient.ts` (`API_BASE_URL`, `ApiError`).
- `src/types/game.ts` — client mirror of the contract (`dealerDiscardDone`, `winnerPlayerIds` included).
- `src/utils/cards.ts` — asset mapping and `RANK_OPTIONS`.
- `tailwind.config.js`, `src/index.css` — café theme.
- `public/cards/**` — card art.

## Verification

- `npm run lint` (oxlint) PASS, 0 warnings.
- `npm run build` (`tsc -b && vite build`) PASS.
- Live run against the backend: guest entry, room create/join/ready/start (15/14 deal), dealer discard (dealer-only enforced), turn hand-off, draw, meld/discard availability — all confirmed over real Socket.IO.

## Known gaps (tracked in `docs/INTEGRITY_AUDIT.md`)

- Invitation links are generated but the SPA does not parse `?join=`/`/join/:code` yet (F-08).
- Opponent "online" in-game is stale because engine presence isn't synced with room presence (F-06).
- Room socket failures are not surfaced to the UI (F-07).
- R-21 return-discard-and-draw fallback is not yet offered (F-05).
- No frontend test runner yet (F-13); leftover template assets/title (F-15).
- Drag-and-drop, animations, sound, and responsive/a11y polish (Tasks 6.14/7.6/7.7) remain future work.

## Deferred

- Persistence, reconnection UX beyond token resume, spectator mode, 3D client (Phase 9).
