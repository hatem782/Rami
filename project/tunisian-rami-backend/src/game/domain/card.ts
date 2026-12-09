import { CardInstance, Suit } from './types';

export const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];

export const RANKS: string[] = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
];

export const JOKERS_PER_GAME = 4;
export const DECKS_PER_GAME = 2;
export const CARDS_PER_DECK = SUITS.length * RANKS.length;

export function isJoker(card: CardInstance): boolean {
  return card.joker;
}

export function cardValue(card: CardInstance): number {
  if (card.joker) return 10;
  switch (card.rank) {
    case 'A':
    case 'J':
    case 'Q':
    case 'K':
    case '10':
      return 10;
    default: {
      const n = Number(card.rank);
      return Number.isFinite(n) ? n : 10;
    }
  }
}

export function meldValue(meld: { cards: CardInstance[] }): number {
  return meld.cards.reduce((sum, card) => sum + cardValue(card), 0);
}
