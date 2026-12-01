import pypandoc

content = r"""# Tunisian Rami — Detailed Development Task Plan

**Architecture decision:** two independent Git repositories. No monorepo, no shared packages, and no separate game-engine repository.

- `tunisian-rami-backend` — NestJS, TypeScript, PostgreSQL, Prisma **6.3.1**, Socket.IO.
- `tunisian-rami-frontend` — Vite, React, TypeScript, Tailwind CSS, Socket.IO Client.
- Build a complete playable **2D** game first.
- Add a **3D frontend** later, reusing the same backend API and real-time protocol.

> Important: The exact Tunisian Rami rules must be confirmed before implementing rule-dependent behavior. Any unconfirmed rule is an explicit open question, not an implementation assumption.

---

# 0. Agreed Architecture and Project Boundaries

## 0.1 Backend responsibilities

The NestJS backend is authoritative. It owns:

- Guest/player identity and sessions.
- Room creation, joining, leaving, and invitations.
- Player presence and room membership.
- Game setup and lifecycle.
- Deck creation, shuffling, dealing, and card ownership.
- Turn order and turn validation.
- Combination validation and all game rules.
- Move validation and state transitions.
- Scoring and round/game completion.
- Persistent data and game history.
- REST endpoints and Socket.IO events.
- Reconnection and recovery of a player's authorized game view.

The backend must never trust the frontend to decide whether a move is legal.

## 0.2 Frontend responsibilities

The Vite/React frontend owns presentation and user interaction:

- Lobby and room screens.
- Player names, avatars, and presence indicators.
- 2D table and card rendering.
- Card selection, dragging, arranging, and animations.
- Displaying the current player's hand.
- Displaying public table combinations and opponents' public information.
- Sound and visual feedback, if implemented.
- Responsive layout and accessibility.

The frontend may provide immediate interaction feedback, but the backend remains the final authority on every move.

## 0.3 Future 3D frontend

The 3D experience is a later presentation layer, not a backend rewrite.

- Keep game rules, room management, player state, and turn logic in NestJS.
- Keep REST and Socket.IO contracts independent of rendering technology.
- Avoid sending Three.js objects, scene data, or renderer-specific structures through the API.
- The 2D and 3D clients must consume the same logical game state.
- The future 3D client may replace the 2D client or coexist with it.

## 0.4 Repository boundaries

Create exactly these two repositories:

1. `tunisian-rami-backend`
2. `tunisian-rami-frontend`

Each repository has its own:

- Git history.
- `package.json`.
- Dependencies.
- Environment files.
- README.
- Build and test commands.
- Deployment configuration.

Do not create a monorepo, shared-types package, shared game-engine package, or microservices at this stage. Keep backend game logic inside the NestJS application. Define and document API/event contracts clearly; mirror only the necessary client-facing TypeScript types in the frontend.

---

# Phase 1 — Create and Initialize Both Repositories

## Backend repository

### Task 1.1 — Create the backend Git repository

Create `tunisian-rami-backend`.

- Initialize Git.
- Add a `.gitignore` suitable for Node.js, NestJS, Prisma, and local environment files.
- Add a README with setup and run instructions.
- Add `.env.example`.
- Ensure `.env`, secrets, build output, and dependencies are ignored.

**Acceptance criteria**

- The repository is independent.
- The initial commit contains no secrets.
- A new developer can understand how to install and run the project.

### Task 1.2 — Initialize NestJS

- Create a NestJS TypeScript application at the repository root.
- Install dependencies.
- Verify the development server starts.
- Verify a production build succeeds.
- Keep the standard NestJS structure until there is a reason to change it.

**Acceptance criteria**

- NestJS starts locally.
- The application builds without errors.

### Task 1.3 — Establish initial NestJS modules

Create only the initial modules needed for the project:

- `config`
- `database`
- `health`
- `players` (or `users`, depending on the agreed identity model)
- `rooms`
- `game`

Create module, controller, and service files where useful, but do not implement all game functionality yet.

**Acceptance criteria**

- Modules are registered correctly.
- Responsibilities are understandable.
- The application still starts successfully.

### Task 1.4 — Configure environment handling

Prepare configuration for:

- Application port.
- Database connection URL.
- Frontend origin / allowed origins.
- Session or authentication secrets, when selected.
- Node environment.
- Logging configuration, if needed.

- Use environment variables.
- Validate required variables at startup.
- Never commit actual secrets.

**Acceptance criteria**

- `.env.example` documents required variables.
- Missing required configuration produces a clear startup error.

### Task 1.5 — Add a health endpoint

Implement `GET /api/health`.

- Return a simple status response.
- Keep it suitable for local checks and future deployment health checks.

**Acceptance criteria**

- The endpoint returns a successful response while the server is healthy.

## Frontend repository

### Task 1.6 — Create the frontend Git repository

Create `tunisian-rami-frontend`.

- Initialize Git separately from the backend.
- Add a suitable `.gitignore`.
- Add a README.
- Add `.env.example`.

### Task 1.7 — Initialize Vite, React, and TypeScript

- Create a Vite React TypeScript application at the repository root.
- Install dependencies.
- Verify the development server starts.
- Verify a production build succeeds.

**Acceptance criteria**

- The frontend runs independently of the backend.
- The frontend repository has its own Git history and dependencies.

### Task 1.8 — Install and configure Tailwind CSS

- Install a Tailwind version compatible with the selected Vite setup.
- Configure the required Vite integration.
- Add global styles and a small set of design tokens.
- Verify utility classes work in the application.

### Task 1.9 — Establish a practical frontend structure

Start with a structure similar to:

```text
src/
├── assets/
├── components/
├── features/
├── layouts/
├── pages/
├── services/
├── hooks/
├── contexts/
├── types/
├── utils/
├── styles/
└── main.tsx
```

- Organize by feature when the application grows.
- Avoid creating empty abstractions or excessive directories without a real need.
- Keep rendering components separate from API/socket service code.

### Task 1.10 — Configure frontend environment variables

Prepare Vite variables for:

- Backend REST base URL.
- Backend Socket.IO URL.

Use separate local and production values as appropriate. Only expose values intended to be public in the browser.

## Connect the two independent applications

### Task 1.11 — Configure backend CORS and API conventions

- Configure CORS for the frontend development origin.
- Establish `/api` as the REST route prefix.
- Define consistent error response conventions.
- Keep production allowed origins configurable.

### Task 1.12 — Connect frontend HTTP requests to NestJS

- Create one centralized HTTP client/service.
- Configure its base URL from the frontend environment.
- Call `GET /api/health` from the frontend.
- Display connection status or a useful error during development.

**Acceptance criteria**

- The browser frontend can successfully call the NestJS backend.
- CORS is configured correctly.
- Network failures are handled without crashing the UI.

### Task 1.13 — Configure Socket.IO on NestJS

- Install and configure Socket.IO through a NestJS gateway.
- Configure allowed origins.
- Handle connection and disconnection.
- Add a simple test event.
- Keep gateway code separate from game rules.

### Task 1.14 — Connect Socket.IO Client

- Install Socket.IO Client in the frontend.
- Create a centralized socket service.
- Connect to the backend.
- Listen for the test event.
- Handle connection errors and disconnections.

**Acceptance criteria**

- The frontend establishes a Socket.IO connection to NestJS.
- The backend detects the connection.
- A test event can travel from server to client.
- Socket connection lifecycle is not duplicated across components.

## Database foundation

### Task 1.15 — Configure PostgreSQL and Prisma 6.3.1

- Install Prisma CLI and client at version **6.3.1**.
- Do not upgrade to Prisma 7 for this project setup.
- Configure the schema and PostgreSQL datasource according to Prisma 6.3.1 conventions.
- Read the connection string from an environment variable.
- Create a NestJS Prisma service and module.
- Add scripts for generation, migration, and local development.

### Task 1.16 — Verify database connectivity

- Configure the local database.
- Supply the actual connection string through `.env`.
- Run Prisma generation.
- Run an initial migration when the database is available.
- Verify NestJS can connect and disconnect cleanly.

**Acceptance criteria for Phase 1**

- Two separate Git repositories exist.
- NestJS and Vite/React both run and build independently.
- HTTP communication works.
- Socket.IO communication works.
- PostgreSQL and Prisma 6.3.1 are configured.
- No monorepo or shared package has been introduced.

---

# Phase 2 — Confirm Tunisian Rami Rules and Model the Game

## Task 2.1 — Write the authoritative rules specification

Before implementing game logic, confirm the exact variant being played.

Document the answers to these questions:

- How many players can participate?
- How many standard decks are used?
- How many jokers are included?
- How many cards are dealt to each player?
- Who starts the game, and how is the starting player selected?
- What are the draw options on a turn?
- Must a player discard to finish a turn?
- What constitutes a valid sequence?
- What constitutes a valid group?
- Is there a minimum opening value or opening condition?
- How can jokers be used?
- Can a joker be replaced, and under what conditions?
- Can players add cards to combinations already on the table?
- Can players rearrange table combinations?
- What happens when the draw pile is empty?
- What ends a round?
- How are points calculated?
- How does the overall game end?

Record unresolved questions explicitly. Do not guess.

### Task 2.2 — Define the domain terminology

Create a short glossary for concepts such as:

- Player.
- Room.
- Match/game.
- Round.
- Turn.
- Deck.
- Card instance.
- Hand.
- Draw pile.
- Discard pile.
- Combination.
- Sequence.
- Group.
- Joker.
- Table meld.

Use consistent names in backend code and API documentation.

### Task 2.3 — Define card identity

Represent each physical card separately.

A card should include:

- Unique instance ID.
- Rank, when applicable.
- Suit, when applicable.
- Deck/copy identifier.
- Joker designation, where applicable.

Two physical cards may have the same face but must have different instance IDs.

### Task 2.4 — Define game state

Specify the server-side game state, including:

- Game ID.
- Room ID.
- Player order.
- Current player.
- Player hands.
- Draw pile.
- Discard pile.
- Public table combinations.
- Round status.
- Turn status.
- Scores.
- Relevant timestamps or sequence/version number.

Define which fields are private and which are public.

### Task 2.5 — Define player-specific game views

Create a projection of the game state for each player.

A player should receive:

- Their own cards.
- Public table combinations.
- Public discard information.
- Player names and public statuses.
- Whose turn it is.
- Other permitted game information.

A player must not receive opponents' hidden cards or the full draw-pile order.

### Task 2.6 — Define state transitions

Document valid game transitions, such as:

- Waiting for players.
- Ready to start.
- Dealing.
- In progress.
- Waiting for a move.
- Round completed.
- Match completed.
- Cancelled.

Specify which actions are valid in each state.

---

# Phase 3 — Implement the Backend Game Engine

All game logic remains inside the NestJS backend. Do not create a separate game-engine repository.

### Task 3.1 — Implement card/deck creation

- Generate the configured deck or decks.
- Assign unique IDs to physical cards.
- Include the confirmed number of jokers.
- Verify the expected deck size.
- Keep deck generation deterministic in tests where possible.

### Task 3.2 — Implement secure shuffling

- Shuffle on the server.
- Use a suitable secure random source for production shuffling.
- Make tests reproducible through an injected or controlled random source.
- Never let a client choose or inspect the shuffled order.

### Task 3.3 — Implement dealing

- Deal the confirmed number of cards.
- Assign cards to the correct players.
- Keep the remaining cards in the draw pile.
- Verify that no card is duplicated or lost during dealing.

### Task 3.4 — Implement sequence validation

Implement the exact sequence rules from the confirmed specification.

Test:

- Valid sequences.
- Invalid gaps.
- Invalid duplicate ranks.
- Suit restrictions.
- Minimum and maximum lengths, if applicable.
- Joker cases.

### Task 3.5 — Implement group validation

Implement the exact group rules.

Test:

- Valid groups.
- Duplicate or conflicting cards.
- Suit restrictions.
- Rank restrictions.
- Joker cases.

### Task 3.6 — Implement opening validation

- Validate the opening requirement.
- Calculate values if the rules use card points.
- Reject incomplete or invalid openings.
- Return a clear reason for rejection.

### Task 3.7 — Implement joker rules

Implement only the confirmed joker behavior.

Cover:

- Joker use in sequences.
- Joker use in groups.
- Replacement rules.
- Restrictions on moving or reusing jokers.
- Scoring consequences, if any.

### Task 3.8 — Implement table combination operations

If permitted by the rules, implement:

- Laying down a new combination.
- Adding a card to an existing combination.
- Rearranging combinations.
- Replacing a joker.

Every operation must leave the table in a valid state.

### Task 3.9 — Implement turn management

- Track the current player.
- Validate that only the current player can act.
- Validate action order.
- Handle drawing.
- Handle laying down combinations.
- Handle discarding.
- Advance to the next player only when the turn is complete.

### Task 3.10 — Implement round and scoring logic

- Detect round completion.
- Calculate scores according to the confirmed rules.
- Record round results.
- Determine whether another round is required.
- Determine when the overall game is complete.

### Task 3.11 — Implement an authoritative move processor

Create a service that:

1. Receives a player's requested action.
2. Identifies the authenticated player and active game.
3. Checks game and turn state.
4. Validates the action.
5. Applies the state transition.
6. Persists the required state.
7. Produces updated player-specific views.
8. Publishes the resulting event.

Rejected actions must not partially modify game state.

### Task 3.12 — Add game-engine unit tests

Cover:

- Deck size and unique card IDs.
- Shuffling invariants.
- Dealing.
- Sequence and group validation.
- Joker behavior.
- Opening conditions.
- Turn order.
- Illegal moves.
- Round completion.
- Scoring.
- Hidden-card privacy.

**Acceptance criteria for Phase 3**

- The backend can run a complete game simulation without a frontend.
- Invalid moves are rejected.
- Valid moves produce the expected state transitions.
- Private cards never leak into public/player-specific views.

---

# Phase 4 — Rooms, Players, Sessions, and Multiplayer

### Task 4.1 — Decide the guest identity model

Define how a guest is identified and how their session survives refreshes or temporary disconnections.

Do not require account registration for the initial guest experience unless the product requirements change.

### Task 4.2 — Implement player sessions

- Create a guest session.
- Assign a stable player identifier.
- Validate session credentials on HTTP and Socket.IO connections.
- Support session restoration.
- Avoid trusting a player ID supplied without authentication.

### Task 4.3 — Implement room creation

- Allow a player to create a room.
- Generate a unique room identifier.
- Set room configuration.
- Assign the creator as host.
- Return an invitation link or room code.

### Task 4.4 — Implement joining a room

- Join through a room link or code.
- Validate room existence and availability.
- Enforce player capacity.
- Prevent invalid duplicate membership.
- Return the joining player's authorized room view.

### Task 4.5 — Implement leaving a room

- Allow a player to leave before a match starts.
- Define what happens if the host leaves.
- Define what happens if a player disconnects during a match.
- Prevent room state from becoming inconsistent.

### Task 4.6 — Implement room readiness

- Track connected players.
- Track readiness if the selected UX requires it.
- Validate minimum player count.
- Allow the host to start when all start conditions are satisfied.

### Task 4.7 — Implement room lifecycle

Handle:

- Waiting.
- Ready.
- Starting.
- In progress.
- Finished.
- Cancelled.
- Expired/closed.

### Task 4.8 — Implement invitation links

- Generate shareable room URLs.
- Validate invitation tokens or room identifiers.
- Handle expired, invalid, full, and already-started rooms.
- Do not expose private server data in invitation URLs.

### Task 4.9 — Implement Socket.IO room membership

- Join the appropriate Socket.IO room after server-side validation.
- Associate the socket with the authenticated player/session.
- Handle multiple tabs or reconnections according to the chosen policy.
- Never treat a Socket.IO room name as authorization by itself.

### Task 4.10 — Implement player presence

Track:

- Connected.
- Disconnected.
- Reconnecting.
- Away, if required.

Broadcast appropriate public presence changes.

### Task 4.11 — Implement reconnection

- Restore a player's authorized state after reconnecting.
- Avoid dealing a second hand or duplicating a player.
- Handle stale sockets.
- Handle a reconnect while it is the player's turn.
- Define a timeout or abandonment policy.

### Task 4.12 — Test multiplayer room scenarios

Test:

- Room creation.
- Joining from multiple clients.
- Full rooms.
- Invalid invitation links.
- Host leaving.
- Player disconnecting.
- Player reconnecting.
- Two simultaneous action requests.
- Starting a game with valid and invalid player counts.

---

# Phase 5 — Stable API and Real-Time Contract

The API and Socket.IO contract must remain independent of whether the frontend is 2D or 3D.

### Task 5.1 — Document REST endpoints

Document endpoints for:

- Health.
- Guest session creation/restoration.
- Room creation.
- Room lookup.
- Joining a room.
- Leaving a room.
- Room configuration.
- Starting a game.
- Retrieving the caller's current game view.
- Retrieving permitted game history, if included.

Specify request and response examples.

### Task 5.2 — Document Socket.IO client events

Define events for actions such as:

- Join room.
- Leave room.
- Set ready.
- Start game.
- Draw card.
- Lay down combination.
- Add to table combination.
- Discard card.
- Request permitted state refresh.

Use names and payloads that reflect the confirmed rules.

### Task 5.3 — Document Socket.IO server events

Define events for:

- Room/player updates.
- Game started.
- Turn changed.
- Card drawn (only to the appropriate player).
- Combination laid down.
- Table updated.
- Card discarded.
- Player disconnected/reconnected.
- Round completed.
- Game completed.
- Action rejected.

### Task 5.4 — Define event envelope and error format

Use a consistent structure containing, where appropriate:

- Event or action identifier.
- Game/room identifier.
- State version or sequence.
- Payload.
- Error code and safe user-facing message.

Do not send stack traces or internal server details to clients.

### Task 5.5 — Define state synchronization and ordering

- Include a state version or sequence number.
- Reject stale or duplicate actions where necessary.
- Ensure clients can detect missed updates.
- Provide an authorized state refresh path.
- Define how simultaneous requests are serialized.

### Task 5.6 — Add contract-level tests

Verify that:

- Frontend action payloads match backend expectations.
- Backend events match documented client expectations.
- A 2D client and a future 3D client can use the same logical contract.

---

# Phase 6 — Build the Playable 2D Frontend

## UI foundation

### Task 6.1 — Define the visual direction

Create a consistent Tunisian café-inspired visual identity.

Possible visual elements:

- Traditional dark playing surface.
- Woven cream/beige table border inspired by the supplied tapis reference.
- Warm lighting and restrained café details.
- Clear card contrast and readable typography.
- Decorative details that do not obstruct gameplay.

Keep the interface functional before adding extensive decoration.

### Task 6.2 — Create the application navigation

Implement the main screens:

- Landing page.
- Guest name/session entry.
- Lobby.
- Create room.
- Join room.
- Waiting room.
- Game table.
- Results screen.

### Task 6.3 — Implement guest entry

- Let a player enter a display name.
- Create or restore their guest session through the backend.
- Show useful loading and error states.
- Do not treat a display name as authentication.

### Task 6.4 — Implement the lobby

Include:

- Create room.
- Join by invitation link/code.
- Player identity.
- Basic instructions.
- Connection status.

### Task 6.5 — Implement room creation and joining UI

- Create a room using the backend API.
- Display the invitation link.
- Provide a copy-link action.
- Join rooms through a link or code.
- Display errors for full, expired, or unavailable rooms.

### Task 6.6 — Implement the waiting room

Display:

- Room code/link.
- Players in the room.
- Host indicator.
- Connection status.
- Ready status, if used.
- Start control for the authorized host.

### Task 6.7 — Prepare card assets

Use the existing `cards` folder supplied for the project.

It contains card artwork in SVG and PNG formats.

Requirements:

- Inspect and catalogue the actual assets before implementation.
- Identify face assets, joker assets, and card-back assets.
- The two physical decks have different back/background colors: one blue and one red.
- Reuse face artwork when two decks contain the same face.
- Keep physical card identity in application data, not by duplicating image files.
- Keep card face and card back rendering separate.
- Provide a fallback if an asset is missing.

Do not assume the exact card/joker count from the asset folder alone; reconcile it with the confirmed rules and actual assets.

### Task 6.8 — Implement card components

Create reusable UI components for:

- Card face.
- Card back.
- Selected card.
- Disabled card.
- Card in a player's hand.
- Card in a table combination.

Each rendered card must be associated with its backend card instance ID.

### Task 6.9 — Implement the 2D game table

- Create the central playing surface.
- Display public combinations.
- Display discard pile and draw pile as permitted.
- Display player areas.
- Display turn indicator.
- Adapt the layout to different screen sizes.

### Task 6.10 — Implement the player's hand

- Render the player's own cards.
- Support selection.
- Support arranging/reordering cards locally.
- Make card faces readable.
- Distinguish selected and unselected cards.
- Ensure local arrangement does not change server game state until an action is submitted.

### Task 6.11 — Implement card interactions

Implement interactions appropriate to the confirmed rules:

- Select cards.
- Deselect cards.
- Drag or arrange cards.
- Choose a card to draw/discard.
- Submit a combination.
- Cancel an unsubmitted selection.

The backend must validate every submitted action.

### Task 6.12 — Implement game action controls

Display only actions valid for the current player and game state, such as:

- Draw.
- Lay down.
- Add to a combination.
- Discard.
- End turn, if the rules require a separate action.

The backend remains authoritative even if the UI hides unavailable actions.

### Task 6.13 — Implement real-time UI updates

Subscribe to the documented Socket.IO events and update:

- Player presence.
- Turn indicator.
- Public table.
- Discard information.
- Scores.
- Round/game status.

Avoid applying the same event twice.

### Task 6.14 — Implement optimistic feedback carefully

- Show immediate selection and interaction feedback.
- Do not permanently apply a game move before server confirmation.
- Handle rejected moves.
- Restore or refresh state after an error.
- Prevent accidental duplicate submissions.

### Task 6.15 — Implement results and score screens

Display:

- Round result.
- Player scores.
- Game completion.
- Relevant next actions, such as another round or returning to lobby.

### Task 6.16 — Add responsive layouts

Test:

- Desktop.
- Laptop.
- Tablet.
- Mobile portrait.
- Mobile landscape.

Prioritize a usable card layout at narrow widths.

---

# Phase 7 — Complete Gameplay, UX, and Quality

### Task 7.1 — Run complete end-to-end games

Use multiple browser sessions to verify a complete match from room creation to game completion.

### Task 7.2 — Test invalid actions

Verify that:

- A non-current player cannot play.
- A player cannot play another player's card.
- Invalid combinations are rejected.
- A player cannot submit actions in the wrong game state.
- Duplicate requests do not duplicate moves.
- A disconnected player cannot bypass validation.

### Task 7.3 — Test privacy

Verify:

- A player sees only their own hand.
- Opponents' hands are never included in events or API responses.
- The draw-pile order is never exposed.
- Room/session credentials are not leaked.
- Invitation links reveal no unnecessary private information.

### Task 7.4 — Test concurrency

Test simultaneous actions, duplicate events, stale state versions, and reconnection during a turn.

### Task 7.5 — Improve error handling

Provide understandable messages for:

- Network failure.
- Room unavailable.
- Invalid action.
- Session expired.
- Disconnection.
- Reconnection failure.
- Server error.

### Task 7.6 — Add sound and animation where useful

Add restrained feedback for:

- Drawing.
- Discarding.
- Laying down cards.
- Turn changes.
- Round completion.

Animations must not delay or prevent gameplay.

### Task 7.7 — Accessibility and usability review

- Ensure readable contrast.
- Provide keyboard-accessible controls where practical.
- Avoid relying on color alone for important status.
- Provide clear action labels.
- Respect reduced-motion preferences.

### Task 7.8 — Performance review

- Avoid unnecessary React re-renders.
- Avoid broadcasting private or unchanged data.
- Keep Socket.IO payloads reasonably small.
- Profile card rendering with a full hand and table.
- Verify performance with several connected players.

---

# Phase 8 — Deployment and Production Readiness

### Task 8.1 — Prepare backend production configuration

- Production environment variables.
- Database connection.
- CORS allowlist.
- Logging.
- Health checks.
- Build and start commands.

### Task 8.2 — Prepare frontend production configuration

- Production API URL.
- Production Socket.IO URL.
- Static build.
- Hosting configuration.
- Client-side route fallback, if needed.

### Task 8.3 — Deploy PostgreSQL

- Provision the database.
- Configure credentials securely.
- Run migrations.
- Establish backup and recovery procedures.

### Task 8.4 — Deploy NestJS backend

- Deploy the API and Socket.IO server.
- Configure HTTPS/WSS through the hosting infrastructure.
- Verify WebSocket support.
- Verify CORS and connection handling.

### Task 8.5 — Deploy the frontend

- Deploy the Vite production build.
- Configure the production backend URLs.
- Verify invitation links work from the deployed site.

### Task 8.6 — Production acceptance test

Run a complete multiplayer game using the production frontend and backend.

Verify:

- Guest entry.
- Room creation.
- Invitation.
- Joining.
- Full gameplay.
- Reconnection.
- Scoring.
- Game completion.

---

# Phase 9 — Future 3D Frontend

**Do not start this phase until the 2D version is playable and stable.**

The 3D work belongs to the frontend repository. It must not require a new backend or a separate game rules implementation.

### Task 9.1 — Review the existing frontend/backend contract

- Confirm that game state is renderer-independent.
- Confirm that REST endpoints are not tied to 2D components.
- Confirm that Socket.IO events describe game actions and state changes, not visual effects.
- Identify any 2D-specific assumptions that should be removed.

### Task 9.2 — Choose the 3D rendering stack

Evaluate:

- Three.js.
- React Three Fiber.
- Drei, if useful.

Keep the existing Vite + React application unless there is a concrete reason to change it.

### Task 9.3 — Create the 3D table scene

Implement:

- Table geometry.
- Playing surface.
- Tapis-inspired material and border.
- Camera and lighting.
- Basic scene composition.

### Task 9.4 — Implement 3D cards

- Reuse the existing card face and back assets as textures where appropriate.
- Render cards as 3D objects.
- Preserve card instance IDs.
- Display the correct blue/red deck backs.
- Support selection and interaction.

### Task 9.5 — Implement 3D card interactions

Implement:

- Selecting a card.
- Moving a card.
- Arranging cards.
- Playing a combination.
- Discarding.
- Clear interaction feedback.

Submit the same logical actions expected by the existing backend contract.

### Task 9.6 — Add camera and visual polish

- Suitable camera angle.
- Smooth but restrained movement.
- Lighting and shadows.
- Responsive camera behavior.
- Performance settings for less powerful devices.

### Task 9.7 — Verify 2D/3D compatibility

If both clients are maintained:

- Join the same game using a 2D client and a 3D client.
- Verify both see the same authoritative game state.
- Verify actions from either client are validated by the same backend.
- Verify private card information remains private.

**Acceptance criteria**

- The 3D client uses the existing NestJS backend.
- No duplicate game engine exists in the frontend.
- No backend rewrite is required for 3D rendering.

---

# Phase 10 — Optional Features After the Core Game

Only consider these after the core multiplayer experience is reliable.

- Player accounts and persistent profiles.
- Friends and player invitations.
- Match history and statistics.
- Custom avatars.
- Table themes and card designs.
- Chat or predefined reactions, with appropriate moderation.
- Ranking and matchmaking.
- Private and public rooms.
- Spectator mode, if compatible with privacy and rules.
- Additional visual themes.
- Mobile app packaging, if justified.

Do not add these features at the expense of completing and testing the core game.

---

# Global Definition of Done

A task is complete only when:

1. Its implementation matches the documented requirements.
2. Relevant tests pass.
3. Error cases are handled.
4. No secrets or private game information are exposed.
5. The code builds successfully.
6. Any API/event changes are documented.
7. The task does not introduce unnecessary projects or architecture.

# Key Decisions to Preserve

- Exactly two repositories: backend and frontend.
- Backend: NestJS + TypeScript.
- Frontend: Vite + React + TypeScript + Tailwind CSS.
- Database: PostgreSQL.
- ORM: Prisma **6.3.1**.
- Real-time communication: Socket.IO.
- No monorepo.
- No shared packages.
- No separate game-engine project.
- Backend is authoritative for game rules and state.
- Implement and stabilize the 2D game first.
- Add the 3D frontend later using the same backend contract.
- Confirm the exact Tunisian Rami rules before implementing rule-dependent behavior.
  """

output_path = "/mnt/data/Tunisian_Rami_Development_Tasks.md"
pypandoc.convert_text(content, "md", format="md", outputfile=output_path, extra_args=["--standalone"])
print(output_path)
