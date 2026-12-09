import { GameEngine, GameRuleError } from './game-engine';
import { CardInstance, Rank, Suit } from './types';

function card(suit: Suit, rank: Rank, deckId: 'A' | 'B' = 'A'): CardInstance {
  return {
    cardInstanceId: `${deckId}-${suit}-${rank}`,
    deckId,
    joker: false,
    suit,
    rank,
  };
}

function joker(id = 'A-joker-1'): CardInstance {
  return {
    cardInstanceId: id,
    deckId: 'A',
    joker: true,
    suit: 'joker',
    rank: 'JOKER',
  };
}

function makeGame(playerCount = 2, totalRounds = 1): GameEngine {
  const players = Array.from({ length: playerCount }, (_, i) => ({
    playerId: `p${i + 1}`,
    displayName: `Player ${i + 1}`,
  }));
  return GameEngine.create({
    gameId: 'g1',
    roomId: 'r1',
    players,
    totalRounds,
    dealerPlayerId: 'p1',
  });
}

function afterDealerDiscard(engine: GameEngine): string {
  const state = engine.getState();
  const dealer = state.players.find((p) => p.playerId === state.dealerPlayerId);
  const card = dealer.hand.find((c) => !c.joker) ?? dealer.hand[0];
  engine.dealerDiscard(dealer.playerId, card.cardInstanceId);
  return state.currentPlayerId;
}

describe('GameEngine setup', () => {
  it('rejects fewer than 2 players', () => {
    expect(() => makeGame(1)).toThrow(GameRuleError);
  });

  it('rejects more than 7 players', () => {
    expect(() => makeGame(8)).toThrow(GameRuleError);
  });

  it('deals 15 to the dealer and 14 to others, leaving a draw pile', () => {
    const engine = makeGame(4);
    const state = engine.getState();
    const dealer = state.players.find(
      (p) => p.playerId === state.dealerPlayerId,
    );
    expect(dealer.hand).toHaveLength(15);
    for (const p of state.players.filter((p) => p !== dealer)) {
      expect(p.hand).toHaveLength(14);
    }
    const dealt = 15 + 14 * 3;
    expect(state.drawPile.length + state.discardPile.length).toBe(108 - dealt);
  });

  it('requires the dealer to discard, then gives the next player the turn', () => {
    const engine = makeGame(3);
    const state = engine.getState();
    const next = afterDealerDiscard(engine);
    expect(state.discardPile).toHaveLength(1);
    expect(state.dealerDiscardDone).toBe(true);
    expect(state.currentPlayerId).toBe(next);
    expect(state.currentPlayerId).not.toBe(state.dealerPlayerId);
    expect(state.turnStatus).toBe('must_draw');
  });

  it('rejects dealer discard from a player who is not the dealer', () => {
    const engine = makeGame(2);
    const state = engine.getState();
    const dealer = state.players.find(
      (p) => p.playerId === state.dealerPlayerId,
    )!;
    const other = state.players.find(
      (p) => p.playerId !== state.dealerPlayerId,
    )!;
    const card = dealer.hand.find((c) => !c.joker)!;
    try {
      engine.dealerDiscard(other.playerId, card.cardInstanceId);
      fail('expected rejection');
    } catch (err) {
      expect(err).toBeInstanceOf(GameRuleError);
      expect((err as GameRuleError).code).toBe('not_dealer');
    }
  });

  it('forbids the dealer from discarding a joker while holding naturals', () => {
    const engine = makeGame(2);
    const state = engine.getState();
    const dealer = state.players.find(
      (p) => p.playerId === state.dealerPlayerId,
    )!;
    dealer.hand = [
      joker('A-joker-1'),
      card('hearts', '5'),
      card('diamonds', '6'),
    ];
    try {
      engine.dealerDiscard(dealer.playerId, 'A-joker-1');
      fail('expected rejection');
    } catch (err) {
      expect(err).toBeInstanceOf(GameRuleError);
      expect((err as GameRuleError).code).toBe(
        'cannot_discard_joker_with_natural',
      );
    }
  });
});

describe('GameEngine turn flow', () => {
  it('lets the current player draw then discard, advancing the turn', () => {
    const engine = makeGame(2);
    const state = engine.getState();
    const current = afterDealerDiscard(engine);
    const before = state.currentPlayerId;
    const handBefore = state.players.find((p) => p.playerId === current).hand
      .length;

    engine.drawFromPile(current);
    const actor = state.players.find((p) => p.playerId === current);
    expect(actor.hand).toHaveLength(handBefore + 1);
    expect(state.turnStatus).toBe('may_meld');

    const discardCard = actor.hand.find((c) => !c.joker);
    engine.discard(current, discardCard.cardInstanceId);
    expect(state.currentPlayerId).not.toBe(before);
    expect(state.turnStatus).toBe('must_draw');
  });

  it('rejects actions from a player who is not on turn', () => {
    const engine = makeGame(3);
    const state = engine.getState();
    const current = afterDealerDiscard(engine);
    const other = state.players.find((p) => p.playerId !== current).playerId;
    expect(() => engine.drawFromPile(other)).toThrow(GameRuleError);
  });
});

describe('GameEngine opening', () => {
  function prepareOpening(engine: GameEngine, hand: CardInstance[]) {
    const state = engine.getState();
    const current = afterDealerDiscard(engine);
    const player = state.players.find((p) => p.playerId === current);
    player.hand = hand.slice();
    engine.drawFromPile(current);
    return current;
  }

  it('rejects an opening below the minimum', () => {
    const engine = makeGame(2);
    const ids = ['A-hearts-2', 'A-hearts-3', 'A-hearts-4'];
    const current = prepareOpening(engine, [
      card('hearts', '2'),
      card('hearts', '3'),
      card('hearts', '4'),
      card('spades', '2'),
    ]);
    expect(() =>
      engine.layoutMelds(current, [{ type: 'sequence', cardInstanceIds: ids }]),
    ).toThrow(GameRuleError);
    expect(
      engine.getState().players.find((p) => p.playerId === current).hasOpened,
    ).toBe(false);
  });

  it('accepts a valid opening reaching the minimum', () => {
    const engine = makeGame(2);
    const ids = [
      'A-hearts-9',
      'A-hearts-10',
      'A-hearts-J',
      'A-hearts-Q',
      'A-hearts-K',
      'A-hearts-A',
    ];
    const current = prepareOpening(engine, [
      card('hearts', '9'),
      card('hearts', '10'),
      card('hearts', 'J'),
      card('hearts', 'Q'),
      card('hearts', 'K'),
      card('hearts', 'A'),
      card('spades', '2'),
    ]);
    const melds = engine.layoutMelds(current, [
      { type: 'sequence', cardInstanceIds: ids },
    ]);
    expect(melds).toHaveLength(1);
    const player = engine
      .getState()
      .players.find((p) => p.playerId === current);
    expect(player.hasOpened).toBe(true);
    expect(player.openedValue).toBeGreaterThanOrEqual(51);
    expect(engine.getState().discardThreshold).toBeGreaterThanOrEqual(51);
  });
});

describe('GameEngine going out and scoring', () => {
  it('ends the round when the last natural card is discarded', () => {
    const engine = makeGame(2, 1);
    const state = engine.getState();
    const current = afterDealerDiscard(engine);
    const winner = state.players.find((p) => p.playerId === current);
    winner.hasOpened = true;
    winner.hand = [card('hearts', 'K')];
    state.turnStatus = 'may_meld';
    state.hasDrawnThisTurn = true;

    engine.discard(current, 'A-hearts-K');

    expect(state.status).toBe('game_complete');
    expect(state.winnerPlayerIds).toContain(current);
    expect(state.lastRoundResult.winnerPlayerId).toBe(current);
  });

  it('ends the round with jokers left in hand and applies b\u2019tafdhil', () => {
    const engine = makeGame(2, 1);
    const state = engine.getState();
    const current = afterDealerDiscard(engine);
    const winner = state.players.find((p) => p.playerId === current);
    const opponent = state.players.find((p) => p.playerId !== current);
    opponent.hasOpened = true;
    opponent.hand = [];
    winner.hasOpened = true;
    winner.hand = [joker('A-joker-1'), card('hearts', 'K')];
    state.turnStatus = 'may_meld';
    state.hasDrawnThisTurn = true;

    engine.discard(current, 'A-hearts-K');

    expect(state.status).toBe('game_complete');
    expect(state.lastRoundResult.jokerPenalties[opponent.playerId]).toBe(100);
  });
});

describe('GameEngine discard-pile pickup', () => {
  it('forbids pickup before the player has opened', () => {
    const engine = makeGame(2);
    const current = afterDealerDiscard(engine);
    expect(() => engine.drawFromDiscard(current)).toThrow(GameRuleError);
  });

  it('allows pickup once opened and above threshold', () => {
    const engine = makeGame(2);
    const state = engine.getState();
    const current = afterDealerDiscard(engine);
    const player = state.players.find((p) => p.playerId === current);
    player.hasOpened = true;
    player.tableValue = 51;
    state.discardThreshold = 51;

    const drawn = engine.drawFromDiscard(current);
    expect(drawn).toBeDefined();
    expect(state.mustMeldCardId).toBe(drawn.cardInstanceId);
  });
});

describe('GameEngine privacy', () => {
  it('never exposes opponents hands or the draw-pile order', () => {
    const engine = makeGame(3);
    const state = engine.getState();
    afterDealerDiscard(engine);
    const viewer = state.players[0].playerId;
    const opponent = state.players[1];
    const hiddenId = opponent.hand[0].cardInstanceId;

    const view = engine.getPlayerView(viewer);

    expect(view.myHand.map((c) => c.cardInstanceId)).not.toContain(hiddenId);
    expect(view).not.toHaveProperty('drawPile');
    expect(view.opponents[0]).not.toHaveProperty('hand');
    expect(JSON.stringify(view)).not.toContain(hiddenId);
  });
});
