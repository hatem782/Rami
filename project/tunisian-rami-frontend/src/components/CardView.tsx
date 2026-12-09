import type { CardInstance } from '../types/game';
import { cardBackUrl, cardFrontUrl } from '../utils/cards';

type CardSize = 'sm' | 'md' | 'lg';

const SIZE: Record<CardSize, string> = {
  sm: 'w-9 h-[3.25rem]',
  md: 'w-12 h-[4.25rem]',
  lg: 'w-16 h-[5.75rem]',
};

interface FaceProps {
  card: CardInstance;
  size?: CardSize;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

export function CardFace({
  card,
  size = 'md',
  selected,
  disabled,
  onClick,
}: FaceProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={`${card.joker ? 'Joker' : `${card.rank} of ${card.suit}`}`}
      className={`relative shrink-0 overflow-hidden rounded-md border bg-white shadow-md transition
        ${SIZE[size]}
        ${selected ? 'border-amber-400 ring-2 ring-amber-400 -translate-y-2' : 'border-slate-300'}
        ${onClick ? 'cursor-pointer hover:-translate-y-1' : 'cursor-default'}
        ${disabled ? 'opacity-50' : ''}`}
    >
      <img
        src={cardFrontUrl(card)}
        alt=""
        className="h-full w-full object-contain"
        draggable={false}
      />
    </button>
  );
}

export function CardBack({
  deckId,
  size = 'md',
}: {
  deckId: 'A' | 'B';
  size?: CardSize;
}) {
  return (
    <div
      className={`shrink-0 overflow-hidden rounded-md border border-slate-300 shadow-md ${SIZE[size]}`}
    >
      <img
        src={cardBackUrl(deckId)}
        alt="card back"
        className="h-full w-full object-fill"
        draggable={false}
      />
    </div>
  );
}
