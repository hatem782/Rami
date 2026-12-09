import { handPenalty, kaboutCount, scoreRound } from './scoring';
import { CardInstance, PlayerState, Rank, Suit } from './types';

function card(suit: Suit, rank: Rank): CardInstance {
  return {
    cardInstanceId: `A-${suit}-${rank}`,
    deckId: 'A',
    joker: false,
    suit,
    rank,
  };
}

function joker(): CardInstance {
  return {
    cardInstanceId: 'A-joker-1',
    deckId: 'A',
    joker: true,
    suit: 'joker',
    rank: 'JOKER',
  };
}

function player(
  playerId: string,
  overrides: Partial<PlayerState> = {},
): PlayerState {
  return {
    playerId,
    displayName: playerId,
    seatIndex: 0,
    hand: [],
    hasOpened: true,
    openedValue: 51,
    tableValue: 51,
    score: 0,
    connected: true,
    ...overrides,
  };
}

describe('hand penalty values', () => {
  it('scores face cards, ten, ace and joker as 10', () => {
    expect(
      handPenalty([
        card('hearts', 'A'),
        card('hearts', 'J'),
        card('hearts', 'Q'),
        card('hearts', 'K'),
        card('hearts', '10'),
        joker(),
      ]),
    ).toBe(60);
  });

  it('scores number cards at face value', () => {
    expect(
      handPenalty([
        card('hearts', '4'),
        card('hearts', '7'),
        card('hearts', '9'),
      ]),
    ).toBe(20);
  });

  it('reports kabout counts (50 points each)', () => {
    expect(kaboutCount(200)).toBe(4);
    expect(kaboutCount(49)).toBe(0);
  });
});

describe('scoreRound', () => {
  it('gives winner 0 and penalizes opened losers by hand value', () => {
    const players = [
      player('p1', { hand: [] }),
      player('p2', { hand: [card('hearts', 'K'), card('hearts', '4')] }),
    ];
    const result = scoreRound({
      roundNumber: 1,
      winnerPlayerId: 'p1',
      players,
    });
    expect(result.scores.p1).toBe(0);
    expect(result.scores.p2).toBe(14);
  });

  it('penalizes a player who never opened with 100', () => {
    const players = [
      player('p1', { hand: [] }),
      player('p2', { hasOpened: false, hand: [card('hearts', 'K')] }),
    ];
    const result = scoreRound({
      roundNumber: 1,
      winnerPlayerId: 'p1',
      players,
    });
    expect(result.scores.p2).toBe(100);
  });

  it('applies zal3a +50 to the player whose discard allowed the close', () => {
    const players = [player('p1', { hand: [] }), player('p2')];
    const result = scoreRound({
      roundNumber: 1,
      winnerPlayerId: 'p1',
      players,
      zal3aPlayerId: 'p2',
    });
    expect(result.scores.p2).toBe(50);
  });

  it('applies b\u2019tafdhil joker penalties to a chosen opponent', () => {
    const players = [player('p1', { hand: [] }), player('p2')];
    const result = scoreRound({
      roundNumber: 1,
      winnerPlayerId: 'p1',
      players,
      jokerDistribution: { p2: 200 },
    });
    expect(result.scores.p2).toBe(200);
  });
});
