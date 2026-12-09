import { cardValue } from './card';
import { CardInstance, PlayerState, RoundResult } from './types';

export const KABOUT_VALUE = 50;
export const NOT_OPENED_PENALTY = 100;
export const ZAL3A_PENALTY = 50;
export const TAFDHIL_JOKER_PENALTY = 100;

export function handPenalty(cards: CardInstance[]): number {
  return cards.reduce((sum, card) => sum + cardValue(card), 0);
}

export interface RoundScoringInput {
  roundNumber: number;
  winnerPlayerId: string;
  players: PlayerState[];
  zal3aPlayerId?: string | null;
  jokerDistribution?: Record<string, number>;
}

export function scoreRound(input: RoundScoringInput): RoundResult {
  const roundPenalties: Record<string, number> = {};
  const jokerPenalties: Record<string, number> = {};
  const zal3aPenalties: Record<string, number> = {};
  const scores: Record<string, number> = {};

  for (const player of input.players) {
    let penalty = 0;
    if (player.playerId === input.winnerPlayerId) {
      penalty = 0;
    } else if (!player.hasOpened) {
      penalty = NOT_OPENED_PENALTY;
    } else {
      penalty = handPenalty(player.hand);
    }
    roundPenalties[player.playerId] = penalty;
    scores[player.playerId] = penalty;
  }

  if (input.jokerDistribution) {
    for (const [playerId, amount] of Object.entries(input.jokerDistribution)) {
      if (amount <= 0) continue;
      jokerPenalties[playerId] = (jokerPenalties[playerId] ?? 0) + amount;
      scores[playerId] = (scores[playerId] ?? 0) + amount;
    }
  }

  if (input.zal3aPlayerId && input.zal3aPlayerId !== input.winnerPlayerId) {
    zal3aPenalties[input.zal3aPlayerId] = ZAL3A_PENALTY;
    scores[input.zal3aPlayerId] =
      (scores[input.zal3aPlayerId] ?? 0) + ZAL3A_PENALTY;
  }

  return {
    roundNumber: input.roundNumber,
    winnerPlayerId: input.winnerPlayerId,
    scores,
    roundPenalties,
    jokerPenalties,
    zal3aPenalties,
  };
}

export function kaboutCount(points: number): number {
  return Math.floor(points / KABOUT_VALUE);
}
