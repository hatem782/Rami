import {
  CARDS_PER_DECK,
  DECKS_PER_GAME,
  JOKERS_PER_GAME,
  RANKS,
  SUITS,
} from './card';
import { CardInstance, DeckId } from './types';

export function buildDeck(decks: number = DECKS_PER_GAME): CardInstance[] {
  const cards: CardInstance[] = [];
  const deckIds: DeckId[] = ['A', 'B'];
  for (let d = 0; d < decks; d += 1) {
    const deckId = deckIds[d] ?? 'A';
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({
          cardInstanceId: `${deckId}-${suit}-${rank}`,
          deckId,
          joker: false,
          suit,
          rank: rank as CardInstance['rank'],
        });
      }
    }
  }
  const jokersPerDeck = Math.floor(JOKERS_PER_GAME / Math.max(decks, 1));
  for (let d = 0; d < decks; d += 1) {
    const deckId = deckIds[d] ?? 'A';
    for (let j = 1; j <= jokersPerDeck; j += 1) {
      cards.push({
        cardInstanceId: `${deckId}-joker-${j}`,
        deckId,
        joker: true,
        suit: 'joker',
        rank: 'JOKER',
      });
    }
  }
  return cards;
}

export function expectedDeckSize(
  decks: number = DECKS_PER_GAME,
  jokers: number = JOKERS_PER_GAME,
): number {
  return decks * CARDS_PER_DECK + jokers;
}

export type RandomFn = () => number;

export function shuffle<T>(items: T[], random: RandomFn = Math.random): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return result;
}
