export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';

export type Rank =
  'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export type JokerSuit = 'joker';

export type DeckId = 'A' | 'B';

export interface CardInstance {
  cardInstanceId: string;
  deckId: DeckId;
  joker: boolean;
  suit: Suit | JokerSuit;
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

export interface PlayerState {
  playerId: string;
  displayName: string;
  seatIndex: number;
  hand: CardInstance[];
  hasOpened: boolean;
  openedValue: number;
  tableValue: number;
  score: number;
  connected: boolean;
}

export interface RoundResult {
  roundNumber: number;
  winnerPlayerId: string;
  scores: Record<string, number>;
  roundPenalties: Record<string, number>;
  jokerPenalties: Record<string, number>;
  zal3aPenalties: Record<string, number>;
}

export interface GameRules {
  playerCount: number;
  openingMinimum: number;
  man3a: number;
  totalRounds: number;
}

export interface GameState {
  gameId: string;
  roomId: string;
  rulesetId: string;
  rulesetVersion: string;
  stateVersion: number;
  status: GameStatus;
  turnStatus: TurnStatus;
  rules: GameRules;
  players: PlayerState[];
  playerOrder: string[];
  currentPlayerId: string | null;
  dealerPlayerId: string | null;
  discardThreshold: number;
  drawPile: CardInstance[];
  discardPile: CardInstance[];
  tableMelds: Meld[];
  roundNumber: number;
  turnNumber: number;
  dealerDiscardDone: boolean;
  hasDrawnThisTurn: boolean;
  mustMeldCardId: string | null;
  discardPickupSourcePlayerId: string | null;
  lastDiscarderPlayerId: string | null;
  roundResults: RoundResult[];
  lastRoundResult?: RoundResult;
  winnerPlayerIds: string[];
  createdAt: string;
  updatedAt: string;
}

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
