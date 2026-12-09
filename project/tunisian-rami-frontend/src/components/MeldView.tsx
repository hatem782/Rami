import type { Meld } from '../types/game';
import { CardFace } from './CardView';

interface Props {
  meld: Meld;
  selected?: boolean;
  onClick?: () => void;
}

export function MeldView({ meld, selected, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col gap-1 rounded-lg border p-1.5 transition
        ${selected ? 'border-amber-400 bg-amber-400/10' : 'border-white/10 bg-black/10'}
        ${onClick ? 'hover:border-amber-300/70' : ''}`}
    >
      <span className="px-0.5 text-left text-[10px] uppercase tracking-wider text-cream/60">
        {meld.type}
      </span>
      <span className="flex -space-x-3">
        {meld.cards.map((card) => (
          <CardFace key={card.cardInstanceId} card={card} size="sm" />
        ))}
      </span>
    </button>
  );
}
