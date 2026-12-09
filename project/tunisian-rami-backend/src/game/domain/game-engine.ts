import { cardValue, meldValue } from './card';
import { buildDeck, RandomFn, shuffle } from './deck';
import { validateMeld, MeldValidationResult } from './meld-validation';
import { scoreRound, TAFDHIL_JOKER_PENALTY } from './scoring';
import {
  CardInstance,
  GameRules,
  GameState,
  Meld,
  MeldType,
  PlayerGameView,
  PlayerState,
  Rank,
} from './types';

export interface GamePlayerInput {
  playerId: string;
  displayName: string;
}

export interface CreateGameOptions {
  gameId: string;
  roomId: string;
  players: GamePlayerInput[];
  rulesetId?: string;
  rulesetVersion?: string;
  openingMinimum?: number;
  totalRounds: number;
  random?: RandomFn;
  dealerPlayerId?: string;
}

export interface MeldInput {
  type: MeldType;
  cardInstanceIds: string[];
  jokerRepresentation?: { cardInstanceId: string; rank: Rank };
}

export class GameRuleError extends Error {
  constructor(
    public readonly code: string,
    message?: string,
  ) {
    super(message ?? code);
    this.name = 'GameRuleError';
  }
}

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 7;
const DEFAULT_OPENING_MINIMUM = 51;
const DEALER_CARD_COUNT = 15;
const OTHER_CARD_COUNT = 14;
const DISCARD_KEEP_TOP = 6;

export class GameEngine {
  private state: GameState;
  private readonly random: RandomFn;
  private meldCounter = 0;

  constructor(state: GameState, random: RandomFn = Math.random) {
    this.state = state;
    this.random = random;
  }

  static create(options: CreateGameOptions): GameEngine {
    const random = options.random ?? Math.random;
    if (options.players.length < MIN_PLAYERS) {
      throw new GameRuleError('not_enough_players');
    }
    if (options.players.length > MAX_PLAYERS) {
      throw new GameRuleError('too_many_players');
    }
    if (!options.totalRounds || options.totalRounds < 1) {
      throw new GameRuleError('invalid_total_rounds');
    }

    const playerOrder = options.players.map((p) => p.playerId);
    const dealerPlayerId =
      options.dealerPlayerId ??
      playerOrder[Math.floor(random() * playerOrder.length)];

    const rules: GameRules = {
      playerCount: options.players.length,
      openingMinimum: options.openingMinimum ?? DEFAULT_OPENING_MINIMUM,
      man3a: options.openingMinimum ?? DEFAULT_OPENING_MINIMUM,
      totalRounds: options.totalRounds,
    };

    const players: PlayerState[] = options.players.map((p, index) => ({
      playerId: p.playerId,
      displayName: p.displayName,
      seatIndex: index,
      hand: [],
      hasOpened: false,
      openedValue: 0,
      tableValue: 0,
      score: 0,
      connected: true,
    }));

    const now = new Date().toISOString();
    const state: GameState = {
      gameId: options.gameId,
      roomId: options.roomId,
      rulesetId: options.rulesetId ?? 'tunisian-rami',
      rulesetVersion: options.rulesetVersion ?? '1.0.0',
      stateVersion: 0,
      status: 'dealing',
      turnStatus: 'must_discard',
      rules,
      players,
      playerOrder,
      currentPlayerId: dealerPlayerId,
      dealerPlayerId,
      discardThreshold: rules.openingMinimum,
      drawPile: [],
      discardPile: [],
      tableMelds: [],
      roundNumber: 1,
      turnNumber: 0,
      dealerDiscardDone: false,
      hasDrawnThisTurn: false,
      mustMeldCardId: null,
      discardPickupSourcePlayerId: null,
      lastDiscarderPlayerId: null,
      roundResults: [],
      winnerPlayerIds: [],
      createdAt: now,
      updatedAt: now,
    };

    const engine = new GameEngine(state, random);
    engine.dealRound();
    return engine;
  }

  getState(): GameState {
    return this.state;
  }

  private touch(): void {
    this.state.stateVersion += 1;
    this.state.updatedAt = new Date().toISOString();
  }

  private getPlayer(playerId: string): PlayerState {
    const player = this.state.players.find((p) => p.playerId === playerId);
    if (!player) throw new GameRuleError('player_not_found');
    return player;
  }

  private requireCurrentPlayer(playerId: string): PlayerState {
    if (this.state.currentPlayerId !== playerId) {
      throw new GameRuleError('not_your_turn');
    }
    return this.getPlayer(playerId);
  }

  private nextPlayerId(fromPlayerId: string): string {
    const order = this.state.playerOrder;
    const index = order.indexOf(fromPlayerId);
    return order[(index + 1) % order.length];
  }

  private dealRound(): void {
    const deck = shuffle(buildDeck(), this.random);
    const state = this.state;
    for (const player of state.players) {
      player.hand = [];
      player.hasOpened = false;
      player.openedValue = 0;
      player.tableValue = 0;
    }
    state.tableMelds = [];
    state.discardPile = [];
    const drawPile = deck.slice();

    for (const player of state.players) {
      const count =
        player.playerId === state.dealerPlayerId
          ? DEALER_CARD_COUNT
          : OTHER_CARD_COUNT;
      for (let i = 0; i < count; i += 1) {
        const card = drawPile.pop();
        if (!card) throw new GameRuleError('deck_exhausted');
        player.hand.push(card);
      }
    }

    state.drawPile = drawPile;
    state.status = 'in_progress';
    state.turnStatus = 'must_discard';
    state.currentPlayerId = state.dealerPlayerId;
    state.dealerDiscardDone = false;
    state.hasDrawnThisTurn = false;
    state.mustMeldCardId = null;
    state.discardPickupSourcePlayerId = null;
    state.lastDiscarderPlayerId = null;
    this.touch();
  }

  dealerDiscard(playerId: string, cardInstanceId: string): void {
    if (playerId !== this.state.dealerPlayerId) {
      throw new GameRuleError('not_dealer');
    }
    if (this.state.dealerDiscardDone) {
      throw new GameRuleError('dealer_already_discarded');
    }
    const dealer = this.getPlayer(this.state.dealerPlayerId);
    const index = dealer.hand.findIndex(
      (c) => c.cardInstanceId === cardInstanceId,
    );
    if (index === -1) throw new GameRuleError('card_not_in_hand');
    const card = dealer.hand[index];
    if (card.joker && dealer.hand.some((c) => !c.joker)) {
      throw new GameRuleError('cannot_discard_joker_with_natural');
    }
    dealer.hand.splice(index, 1);
    this.state.discardPile.push(card);
    this.state.lastDiscarderPlayerId = dealer.playerId;
    this.state.dealerDiscardDone = true;
    this.state.currentPlayerId = this.nextPlayerId(dealer.playerId);
    this.state.turnStatus = 'must_draw';
    this.state.hasDrawnThisTurn = false;
    this.state.mustMeldCardId = null;
    this.state.discardPickupSourcePlayerId = null;
    this.touch();
  }

  private ensureDrawPile(): void {
    const state = this.state;
    if (state.drawPile.length > 0) return;
    if (state.discardPile.length <= DISCARD_KEEP_TOP) {
      throw new GameRuleError('no_cards_to_draw');
    }
    const keep = state.discardPile.slice(-DISCARD_KEEP_TOP);
    const toShuffle = state.discardPile.slice(0, -DISCARD_KEEP_TOP);
    state.discardPile = keep;
    state.drawPile = shuffle(toShuffle, this.random);
  }

  drawFromPile(playerId: string): CardInstance {
    const player = this.requireCurrentPlayer(playerId);
    this.requireTurnStatus('must_draw');
    this.ensureDrawPile();
    const card = this.state.drawPile.pop();
    if (!card) throw new GameRuleError('no_cards_to_draw');
    player.hand.push(card);
    this.state.hasDrawnThisTurn = true;
    this.state.turnStatus = 'may_meld';
    this.state.mustMeldCardId = null;
    this.state.discardPickupSourcePlayerId = null;
    this.touch();
    return card;
  }

  drawFromDiscard(playerId: string): CardInstance {
    const player = this.requireCurrentPlayer(playerId);
    this.requireTurnStatus('must_draw');
    if (this.state.discardPile.length === 0) {
      throw new GameRuleError('discard_empty');
    }
    if (!this.canPickFromDiscard(player)) {
      throw new GameRuleError('discard_threshold_not_met');
    }
    const card = this.state.discardPile.pop();
    player.hand.push(card);
    this.state.hasDrawnThisTurn = true;
    this.state.turnStatus = 'may_meld';
    this.state.mustMeldCardId = card.cardInstanceId;
    this.state.discardPickupSourcePlayerId = this.state.lastDiscarderPlayerId;
    this.touch();
    return card;
  }

  canPickFromDiscard(player: PlayerState): boolean {
    if (!player.hasOpened) return false;
    return player.tableValue >= this.state.discardThreshold;
  }

  private requireTurnStatus(status: 'must_draw' | 'may_meld' | 'must_discard') {
    if (this.state.turnStatus !== status) {
      throw new GameRuleError('invalid_turn_state');
    }
  }

  private findHandCard(
    player: PlayerState,
    cardInstanceId: string,
  ): CardInstance {
    const card = player.hand.find((c) => c.cardInstanceId === cardInstanceId);
    if (!card) throw new GameRuleError('card_not_in_hand');
    return card;
  }

  private validateMeldInput(
    player: PlayerState,
    input: MeldInput,
  ): {
    type: MeldType;
    cards: CardInstance[];
    representation?;
    result: MeldValidationResult;
  } {
    const cards = input.cardInstanceIds.map((id) =>
      this.findHandCard(player, id),
    );
    const representation = input.jokerRepresentation;
    const result = validateMeld(input.type, cards, representation);
    if (!result.valid) throw new GameRuleError(`invalid_meld:${result.reason}`);
    return { type: input.type, cards, representation, result };
  }

  layoutMelds(playerId: string, melds: MeldInput[]): Meld[] {
    const player = this.requireCurrentPlayer(playerId);
    this.requireTurnStatus('may_meld');
    if (!this.state.hasDrawnThisTurn)
      throw new GameRuleError('must_draw_first');
    if (melds.length === 0) throw new GameRuleError('no_melds');

    const usedIds = new Set<string>();
    const validated = melds.map((m) => {
      for (const id of m.cardInstanceIds) {
        if (usedIds.has(id)) throw new GameRuleError('duplicate_card_in_melds');
        usedIds.add(id);
      }
      return this.validateMeldInput(player, m);
    });

    const remainingHand = player.hand.filter(
      (c) => !usedIds.has(c.cardInstanceId),
    );
    if (remainingHand.length < 1) {
      throw new GameRuleError('must_keep_card_to_discard');
    }

    let openingTotal = 0;
    for (const v of validated) openingTotal += meldValue({ cards: v.cards });

    if (!player.hasOpened) {
      if (openingTotal < this.state.rules.openingMinimum) {
        throw new GameRuleError('opening_minimum_not_met');
      }
    }

    const created: Meld[] = [];
    for (const v of validated) {
      const meld: Meld = {
        meldId: `meld-${this.state.roundNumber}-${this.meldCounter++}`,
        type: v.type,
        cards: v.cards,
        ownerPlayerId: player.playerId,
        jokerRepresentation:
          v.result.representedJokerRank && v.representation
            ? v.representation
            : v.result.representedJokerRank
              ? {
                  cardInstanceId: v.cards.find((c) => c.joker).cardInstanceId,
                  rank: v.result.representedJokerRank,
                }
              : undefined,
      };
      created.push(meld);
    }

    player.hand = remainingHand;
    player.tableValue += openingTotal;
    if (!player.hasOpened) {
      player.hasOpened = true;
      player.openedValue = openingTotal;
      if (openingTotal > this.state.discardThreshold) {
        this.state.discardThreshold = openingTotal;
      }
    }

    for (const meld of created) {
      this.state.tableMelds.push(meld);
    }

    if (this.state.mustMeldCardId && usedIds.has(this.state.mustMeldCardId)) {
      this.state.mustMeldCardId = null;
    }

    this.touch();
    return created;
  }

  private orderSequenceCards(cards: CardInstance[]): CardInstance[] {
    const numeric = (card: CardInstance): number => {
      if (card.joker) return -1;
      switch (card.rank) {
        case 'A':
          return 1;
        case 'J':
          return 11;
        case 'Q':
          return 12;
        case 'K':
          return 13;
        default:
          return Number(card.rank);
      }
    };
    return cards.slice().sort((a, b) => numeric(a) - numeric(b));
  }

  addToMeld(playerId: string, meldId: string, cardInstanceId: string): Meld {
    const player = this.requireCurrentPlayer(playerId);
    this.requireTurnStatus('may_meld');
    if (!player.hasOpened) throw new GameRuleError('not_opened');
    const meld = this.state.tableMelds.find((m) => m.meldId === meldId);
    if (!meld) throw new GameRuleError('meld_not_found');
    const card = this.findHandCard(player, cardInstanceId);

    let newCards: CardInstance[];
    if (meld.type === 'sequence') {
      newCards = this.orderSequenceCards([...meld.cards, card]);
    } else {
      newCards = [...meld.cards, card];
    }
    const result = validateMeld(meld.type, newCards, meld.jokerRepresentation);
    if (!result.valid) {
      throw new GameRuleError(`invalid_meld:${result.reason}`);
    }

    player.hand = player.hand.filter(
      (c) => c.cardInstanceId !== cardInstanceId,
    );
    if (player.hand.length < 1) {
      throw new GameRuleError('must_keep_card_to_discard');
    }
    player.tableValue += cardValue(card);
    meld.cards = newCards;
    if (this.state.mustMeldCardId === cardInstanceId) {
      this.state.mustMeldCardId = null;
    }
    this.touch();
    return meld;
  }

  replaceMeldJoker(
    playerId: string,
    meldId: string,
    naturalCardInstanceId: string,
  ): Meld {
    const player = this.requireCurrentPlayer(playerId);
    this.requireTurnStatus('may_meld');
    if (!player.hasOpened) throw new GameRuleError('not_opened');
    const meld = this.state.tableMelds.find((m) => m.meldId === meldId);
    if (!meld) throw new GameRuleError('meld_not_found');
    const jokerCard = meld.cards.find((c) => c.joker);
    if (!jokerCard) throw new GameRuleError('meld_has_no_joker');
    const natural = this.findHandCard(player, naturalCardInstanceId);
    if (natural.joker) throw new GameRuleError('replacement_must_be_natural');

    const newCards = meld.cards.map((c) =>
      c.cardInstanceId === jokerCard.cardInstanceId ? natural : c,
    );
    const ordered =
      meld.type === 'sequence' ? this.orderSequenceCards(newCards) : newCards;
    const result = validateMeld(meld.type, ordered, undefined);
    if (!result.valid) {
      throw new GameRuleError(`invalid_replacement:${result.reason}`);
    }

    player.hand = player.hand.filter(
      (c) => c.cardInstanceId !== naturalCardInstanceId,
    );
    player.hand.push(jokerCard);
    player.tableValue += cardValue(natural) - cardValue(jokerCard);
    meld.cards = ordered;
    meld.jokerRepresentation = undefined;
    if (this.state.mustMeldCardId === naturalCardInstanceId) {
      this.state.mustMeldCardId = null;
    }
    this.touch();
    return meld;
  }

  discard(playerId: string, cardInstanceId: string): void {
    const player = this.requireCurrentPlayer(playerId);
    this.requireTurnStatus('may_meld');
    if (!this.state.hasDrawnThisTurn)
      throw new GameRuleError('must_draw_first');
    if (
      this.state.mustMeldCardId &&
      this.state.mustMeldCardId !== cardInstanceId &&
      player.hand.some((c) => c.cardInstanceId === this.state.mustMeldCardId)
    ) {
      throw new GameRuleError('must_meld_discard_draw');
    }
    const card = this.findHandCard(player, cardInstanceId);
    if (
      card.joker &&
      player.hand.some((c) => !c.joker && c.cardInstanceId !== cardInstanceId)
    ) {
      throw new GameRuleError('cannot_discard_joker_with_natural');
    }

    player.hand = player.hand.filter(
      (c) => c.cardInstanceId !== cardInstanceId,
    );
    this.state.discardPile.push(card);
    this.state.lastDiscarderPlayerId = player.playerId;
    const remainingNaturals = player.hand.filter((c) => !c.joker);
    const hasWon = remainingNaturals.length === 0;

    if (hasWon) {
      this.finishRound(player.playerId);
      return;
    }

    this.advanceTurn(player.playerId);
    this.touch();
  }

  private advanceTurn(fromPlayerId: string): void {
    this.state.currentPlayerId = this.nextPlayerId(fromPlayerId);
    this.state.turnStatus = 'must_draw';
    this.state.hasDrawnThisTurn = false;
    this.state.mustMeldCardId = null;
    this.state.discardPickupSourcePlayerId = null;
    this.state.turnNumber += 1;
  }

  private finishRound(
    winnerPlayerId: string,
    jokerTargetPlayerId?: string,
  ): void {
    const state = this.state;
    const winner = this.getPlayer(winnerPlayerId);
    const leftoverJokers = winner.hand.filter((c) => c.joker).length;
    const jokerDistribution: Record<string, number> = {};
    if (leftoverJokers > 0) {
      const target = jokerTargetPlayerId ?? this.nextPlayerId(winnerPlayerId);
      jokerDistribution[target] =
        (jokerDistribution[target] ?? 0) +
        leftoverJokers * TAFDHIL_JOKER_PENALTY;
    }

    const zal3aPlayerId =
      state.discardPickupSourcePlayerId &&
      state.discardPickupSourcePlayerId !== winnerPlayerId
        ? state.discardPickupSourcePlayerId
        : null;

    const result = scoreRound({
      roundNumber: state.roundNumber,
      winnerPlayerId,
      players: state.players,
      zal3aPlayerId,
      jokerDistribution,
    });

    for (const player of state.players) {
      player.score += result.scores[player.playerId] ?? 0;
    }

    state.lastRoundResult = { ...result, scores: { ...result.scores } };
    state.roundResults.push(state.lastRoundResult);
    state.status = 'round_complete';
    state.currentPlayerId = null;
    state.turnStatus = 'must_discard';
    state.hasDrawnThisTurn = false;
    state.mustMeldCardId = null;

    if (state.roundNumber >= state.rules.totalRounds) {
      const minScore = Math.min(...state.players.map((p) => p.score));
      state.winnerPlayerIds = state.players
        .filter((p) => p.score === minScore)
        .map((p) => p.playerId);
      state.status = 'game_complete';
    }
    this.touch();
  }

  nextRound(): void {
    if (this.state.status !== 'round_complete') {
      throw new GameRuleError('round_not_complete');
    }
    this.state.roundNumber += 1;
    this.state.dealerPlayerId = this.nextPlayerId(this.state.dealerPlayerId);
    this.dealRound();
  }

  getPlayerView(playerId: string): PlayerGameView {
    const player = this.getPlayer(playerId);
    const opponents = this.state.players
      .filter((p) => p.playerId !== playerId)
      .map((p) => ({
        playerId: p.playerId,
        displayName: p.displayName,
        handCount: p.hand.length,
        connected: p.connected,
        hasOpened: p.hasOpened,
        score: p.score,
      }));
    const scores: Record<string, number> = {};
    for (const p of this.state.players) scores[p.playerId] = p.score;

    return {
      gameId: this.state.gameId,
      roomId: this.state.roomId,
      rulesetId: this.state.rulesetId,
      stateVersion: this.state.stateVersion,
      status: this.state.status,
      turnStatus: this.state.turnStatus,
      currentPlayerId: this.state.currentPlayerId,
      dealerPlayerId: this.state.dealerPlayerId,
      playerOrder: this.state.playerOrder.slice(),
      roundNumber: this.state.roundNumber,
      totalRounds: this.state.rules.totalRounds,
      openingMinimum: this.state.rules.openingMinimum,
      discardThreshold: this.state.discardThreshold,
      dealerDiscardDone: this.state.dealerDiscardDone,
      myPlayerId: playerId,
      hasOpened: player.hasOpened,
      myHand: player.hand.slice(),
      opponents,
      drawPileCount: this.state.drawPile.length,
      discardPileTop:
        this.state.discardPile[this.state.discardPile.length - 1] ?? null,
      discardPileCount: this.state.discardPile.length,
      tableMelds: this.state.tableMelds.map((m) => ({
        ...m,
        cards: m.cards.slice(),
      })),
      scores,
      winnerPlayerIds: this.state.winnerPlayerIds.slice(),
      allowedActions: this.allowedActions(player),
    };
  }

  private allowedActions(player: PlayerState): string[] {
    if (this.state.currentPlayerId !== player.playerId) return [];
    const actions: string[] = [];
    if (!this.state.dealerDiscardDone) {
      if (player.playerId === this.state.dealerPlayerId) {
        actions.push('dealer_discard');
      }
      return actions;
    }
    if (this.state.turnStatus === 'must_draw') {
      actions.push('draw_from_pile');
      if (
        this.canPickFromDiscard(player) &&
        this.state.discardPile.length > 0
      ) {
        actions.push('draw_from_discard');
      }
    }
    if (this.state.turnStatus === 'may_meld') {
      actions.push('layout_melds', 'discard');
      if (player.hasOpened) actions.push('add_to_meld', 'replace_joker');
    }
    return actions;
  }
}
