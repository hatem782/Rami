export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';

export type Rank =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K';

export interface CardInstance {
  cardInstanceId: string;
  deckId: 'A' | 'B';
  joker: boolean;
  suit: Suit | 'joker';
  rank: Rank | 'JOKER';
}

export type MeldType = 'sequence' | 'group';

export interface JokerRepresentation {
  cardInstanceId: string;
  rank: Rank;
}

export interface Meld {
  meldId: string;
  type: MeldType;
  cards: CardInstance[];
  jokerRepresentation?: JokerRepresentation;
  ownerPlayerId: string;
}

export type GameStatus =
  | 'waiting'
  | 'ready'
  | 'dealing'
  | 'in_progress'
  | 'round_complete'
  | 'game_complete'
  | 'cancelled';

export type TurnStatus = 'must_draw' | 'may_meld' | 'must_discard';

export interface PublicOpponentView {
  playerId: string;
  displayName: string;
  handCount: number;
  connected: boolean;
  hasOpened: boolean;
  score: number;
}

export interface PlayerGameView {
  gameId: string;
  roomId: string;
  rulesetId: string;
  stateVersion: number;
  status: GameStatus;
  turnStatus: TurnStatus;
  currentPlayerId: string | null;
  dealerPlayerId: string | null;
  playerOrder: string[];
  roundNumber: number;
  totalRounds: number;
  openingMinimum: number;
  discardThreshold: number;
  dealerDiscardDone: boolean;
  myPlayerId: string;
  hasOpened: boolean;
  myHand: CardInstance[];
  opponents: PublicOpponentView[];
  drawPileCount: number;
  discardPileTop: CardInstance | null;
  discardPileCount: number;
  tableMelds: Meld[];
  scores: Record<string, number>;
  winnerPlayerIds: string[];
  allowedActions: string[];
}

export interface RoomConfig {
  minPlayers: number;
  maxPlayers: number;
  openingMinimum: number;
  totalRounds: number;
}

export interface RoomPlayerView {
  playerId: string;
  displayName: string;
  ready: boolean;
  connected: boolean;
  isHost: boolean;
  seatIndex: number;
}

export type RoomStatus =
  | 'waiting'
  | 'ready'
  | 'starting'
  | 'in_progress'
  | 'finished'
  | 'cancelled'
  | 'expired';

export interface RoomView {
  roomId: string;
  hostPlayerId: string;
  status: RoomStatus;
  config: RoomConfig;
  players: RoomPlayerView[];
  gameId: string | null;
  invitationPath: string;
}

export interface GuestSession {
  playerId: string;
  displayName: string;
  token: string;
}

export interface MeldInput {
  type: MeldType;
  cardInstanceIds: string[];
  jokerRepresentation?: JokerRepresentation;
}
