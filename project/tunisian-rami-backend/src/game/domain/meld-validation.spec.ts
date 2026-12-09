import {
  validateGroup,
  validateMeldSet,
  validateSequence,
} from './meld-validation';
import { CardInstance, Meld, Rank, Suit } from './types';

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

describe('sequence validation', () => {
  it('accepts a plain consecutive same-suit run', () => {
    expect(
      validateSequence([
        card('hearts', '3'),
        card('hearts', '4'),
        card('hearts', '5'),
      ]).valid,
    ).toBe(true);
  });

  it('accepts ace low (A-2-3)', () => {
    expect(
      validateSequence([
        card('spades', 'A'),
        card('spades', '2'),
        card('spades', '3'),
      ]).valid,
    ).toBe(true);
  });

  it('accepts ace high (Q-K-A)', () => {
    expect(
      validateSequence([
        card('clubs', 'Q'),
        card('clubs', 'K'),
        card('clubs', 'A'),
      ]).valid,
    ).toBe(true);
  });

  it('rejects wrap-around (K-A-2)', () => {
    expect(
      validateSequence([
        card('clubs', 'K'),
        card('clubs', 'A'),
        card('clubs', '2'),
      ]).valid,
    ).toBe(false);
  });

  it('rejects mixed suits', () => {
    expect(
      validateSequence([
        card('hearts', '3'),
        card('spades', '4'),
        card('hearts', '5'),
      ]).valid,
    ).toBe(false);
  });

  it('rejects duplicate ranks', () => {
    expect(
      validateSequence([
        card('hearts', '3'),
        card('hearts', '3', 'B'),
        card('hearts', '4'),
      ]).valid,
    ).toBe(false);
  });

  it('rejects a gap without a joker', () => {
    expect(
      validateSequence([
        card('hearts', '3'),
        card('hearts', '5'),
        card('hearts', '6'),
      ]).valid,
    ).toBe(false);
  });

  it('accepts a joker filling an internal gap', () => {
    const result = validateSequence([
      card('hearts', '3'),
      card('hearts', '5'),
      joker(),
    ]);
    expect(result.valid).toBe(true);
    expect(result.representedJokerRank).toBe('4');
  });

  it('honors the chosen joker position', () => {
    const result = validateSequence(
      [card('hearts', '3'), card('hearts', '4'), joker()],
      { cardInstanceId: 'A-joker-1', rank: '2' },
    );
    expect(result.valid).toBe(true);
    expect(result.representedJokerRank).toBe('2');
  });

  it('rejects a joker with fewer than two naturals', () => {
    expect(validateSequence([card('hearts', '3'), joker()]).valid).toBe(false);
  });

  it('rejects more than one joker', () => {
    expect(
      validateSequence([
        card('hearts', '3'),
        card('hearts', '4'),
        joker('A-joker-1'),
        joker('B-joker-1'),
      ]).valid,
    ).toBe(false);
  });
});

describe('group validation', () => {
  it('accepts three of a kind with distinct suits', () => {
    expect(
      validateGroup([
        card('hearts', '7'),
        card('diamonds', '7'),
        card('clubs', '7'),
      ]).valid,
    ).toBe(true);
  });

  it('accepts four of a kind', () => {
    expect(
      validateGroup([
        card('hearts', '7'),
        card('diamonds', '7'),
        card('clubs', '7'),
        card('spades', '7'),
      ]).valid,
    ).toBe(true);
  });

  it('rejects a duplicate suit', () => {
    expect(
      validateGroup([
        card('hearts', '7'),
        card('hearts', '7', 'B'),
        card('clubs', '7'),
      ]).valid,
    ).toBe(false);
  });

  it('rejects mixed ranks', () => {
    expect(
      validateGroup([
        card('hearts', '7'),
        card('diamonds', '8'),
        card('clubs', '7'),
      ]).valid,
    ).toBe(false);
  });

  it('rejects a two-card group', () => {
    expect(
      validateGroup([card('hearts', '7'), card('diamonds', '7')]).valid,
    ).toBe(false);
  });

  it('accepts a joker completing a group', () => {
    expect(
      validateGroup([card('hearts', '7'), card('diamonds', '7'), joker()])
        .valid,
    ).toBe(true);
  });
});

describe('meld set', () => {
  it('sums the value of valid melds', () => {
    const melds: Meld[] = [
      {
        meldId: 'm1',
        type: 'sequence',
        ownerPlayerId: 'p1',
        cards: [card('hearts', '9'), card('hearts', '10'), card('hearts', 'J')],
      },
    ];
    const result = validateMeldSet(melds);
    expect(result.valid).toBe(true);
    expect(result.total).toBe(29);
  });

  it('fails when any meld is invalid', () => {
    const melds: Meld[] = [
      {
        meldId: 'm1',
        type: 'group',
        ownerPlayerId: 'p1',
        cards: [card('hearts', '7'), card('hearts', '7', 'B'), joker()],
      },
    ];
    expect(validateMeldSet(melds).valid).toBe(false);
  });
});
