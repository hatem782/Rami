import { buildDeck, expectedDeckSize, shuffle } from './deck';
import { CardInstance } from './types';

describe('deck', () => {
  it('builds 108 cards with 4 jokers and unique ids', () => {
    const deck = buildDeck();
    expect(deck).toHaveLength(expectedDeckSize());
    expect(deck).toHaveLength(108);
    const ids = new Set(deck.map((c) => c.cardInstanceId));
    expect(ids.size).toBe(deck.length);
    expect(deck.filter((c) => c.joker)).toHaveLength(4);
    expect(deck.filter((c) => !c.joker)).toHaveLength(104);
  });

  it('assigns two physical decks with max two of each face', () => {
    const deck = buildDeck();
    const key = (c: CardInstance) => `${c.suit}-${c.rank}`;
    const counts = new Map<string, number>();
    for (const card of deck.filter((c) => !c.joker)) {
      counts.set(key(card), (counts.get(key(card)) ?? 0) + 1);
    }
    for (const value of counts.values()) expect(value).toBe(2);
  });

  it('shuffle preserves the multiset of cards', () => {
    const deck = buildDeck();
    const shuffled = shuffle(deck, () => 0.42);
    const sortIds = (list: CardInstance[]) =>
      list.map((c) => c.cardInstanceId).sort();
    expect(sortIds(shuffled)).toEqual(sortIds(deck));
  });

  it('shuffle is deterministic with an injected random source', () => {
    const deck = buildDeck();
    const a = shuffle(deck, mulberry32(123));
    const b = shuffle(deck, mulberry32(123));
    expect(a.map((c) => c.cardInstanceId)).toEqual(
      b.map((c) => c.cardInstanceId),
    );
  });
});

function mulberry32(seed: number): () => number {
  let value = seed;
  return () => {
    value |= 0;
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
