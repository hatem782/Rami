import type { CardInstance, Rank } from '../types/game';

const RANK_FILE: Record<string, string> = {
  A: 'ace',
  J: 'jack',
  Q: 'queen',
  K: 'king',
};

export function rankFile(rank: Rank): string {
  return RANK_FILE[rank] ?? rank;
}

export function jokerColor(card: CardInstance): 'black' | 'red' {
  return card.deckId === 'A' ? 'black' : 'red';
}

export function cardFrontUrl(card: CardInstance): string {
  if (card.joker) {
    return `/cards/fronts/jokers/${jokerColor(card)}.svg`;
  }
  return `/cards/fronts/${card.suit}/${rankFile(card.rank as Rank)}.svg`;
}

export function cardBackUrl(deckId: 'A' | 'B'): string {
  return `/cards/backs/${deckId === 'A' ? 'blue' : 'red'}.svg`;
}

export function rankLabel(card: CardInstance): string {
  if (card.joker) return 'Joker';
  const map: Record<string, string> = {
    A: 'A',
    J: 'J',
    Q: 'Q',
    K: 'K',
  };
  return map[card.rank] ?? card.rank;
}

export const RANK_OPTIONS: Rank[] = [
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
