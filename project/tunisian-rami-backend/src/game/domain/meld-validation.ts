import { meldValue } from './card';
import {
  CardInstance,
  JokerRepresentation,
  Meld,
  MeldType,
  Rank,
} from './types';

export interface MeldValidationResult {
  valid: boolean;
  reason?: string;
  representedJokerRank?: Rank;
}

function rankToNumber(rank: string): number {
  switch (rank) {
    case 'A':
      return 1;
    case 'J':
      return 11;
    case 'Q':
      return 12;
    case 'K':
      return 13;
    default:
      return Number(rank);
  }
}

function numberToRank(value: number): Rank {
  switch (value) {
    case 1:
    case 14:
      return 'A';
    case 11:
      return 'J';
    case 12:
      return 'Q';
    case 13:
      return 'K';
    default:
      return String(value) as Rank;
  }
}

function naturals(cards: CardInstance[]): CardInstance[] {
  return cards.filter((c) => !c.joker);
}

function jokers(cards: CardInstance[]): CardInstance[] {
  return cards.filter((c) => c.joker);
}

export function validateSequence(
  cards: CardInstance[],
  representation?: JokerRepresentation,
): MeldValidationResult {
  if (cards.length < 3) return { valid: false, reason: 'sequence_too_short' };
  const jok = jokers(cards);
  const nat = naturals(cards);
  if (jok.length > 1) return { valid: false, reason: 'too_many_jokers' };
  if (nat.length < 2) return { valid: false, reason: 'needs_two_naturals' };

  const suit = nat[0].suit;
  if (nat.some((c) => c.suit !== suit)) {
    return { valid: false, reason: 'mixed_suits' };
  }

  const aces = nat.filter((c) => c.rank === 'A');
  if (aces.length > 1) return { valid: false, reason: 'duplicate_rank' };
  const others = nat.filter((c) => c.rank !== 'A');
  const otherValues = others.map((c) => rankToNumber(c.rank));
  if (new Set(otherValues).size !== otherValues.length) {
    return { valid: false, reason: 'duplicate_rank' };
  }

  const aceOptions: Array<number | null> = aces.length ? [1, 14] : [null];
  const n = cards.length;
  const explicitRank = representation?.rank ?? null;

  for (const aceValue of aceOptions) {
    const values =
      aceValue === null ? [...otherValues] : [...otherValues, aceValue];
    if (new Set(values).size !== values.length) continue;

    for (let start = 1; start + n - 1 <= 14; start += 1) {
      const run: number[] = [];
      for (let v = start; v < start + n; v += 1) run.push(v);
      if (!values.every((v) => run.includes(v))) continue;

      const missing = run.filter((v) => !values.includes(v));
      if (jok.length === 0) {
        if (values.length === n && missing.length === 0) {
          return { valid: true };
        }
      } else {
        if (values.length === n - 1 && missing.length === 1) {
          const representedRank = numberToRank(missing[0]);
          if (explicitRank !== null && explicitRank !== representedRank)
            continue;
          return { valid: true, representedJokerRank: representedRank };
        }
      }
    }
  }

  if (explicitRank !== null && jok.length > 0) {
    return { valid: false, reason: 'joker_position_invalid' };
  }
  return { valid: false, reason: 'not_consecutive' };
}

export function validateGroup(cards: CardInstance[]): MeldValidationResult {
  if (cards.length < 3 || cards.length > 4) {
    return { valid: false, reason: 'group_size_invalid' };
  }
  const jok = jokers(cards);
  const nat = naturals(cards);
  if (jok.length > 1) return { valid: false, reason: 'too_many_jokers' };
  if (nat.length < 2) return { valid: false, reason: 'needs_two_naturals' };

  const rank = nat[0].rank;
  if (nat.some((c) => c.rank !== rank)) {
    return { valid: false, reason: 'mixed_ranks' };
  }
  if (nat.length + jok.length > 4) {
    return { valid: false, reason: 'group_too_large' };
  }
  const suits = nat.map((c) => c.suit);
  if (new Set(suits).size !== suits.length) {
    return { valid: false, reason: 'duplicate_suit' };
  }
  return {
    valid: true,
    representedJokerRank: jok.length ? (rank as Rank) : undefined,
  };
}

export function validateMeld(
  type: MeldType,
  cards: CardInstance[],
  representation?: JokerRepresentation,
): MeldValidationResult {
  if (type === 'sequence') return validateSequence(cards, representation);
  return validateGroup(cards);
}

export function validateMeldObject(meld: Meld): MeldValidationResult {
  return validateMeld(meld.type, meld.cards, meld.jokerRepresentation);
}

export function validateMeldSet(melds: Meld[]): {
  valid: boolean;
  total: number;
} {
  let total = 0;
  for (const meld of melds) {
    const result = validateMeldObject(meld);
    if (!result.valid) return { valid: false, total };
    total += meldValue(meld);
  }
  return { valid: true, total };
}
