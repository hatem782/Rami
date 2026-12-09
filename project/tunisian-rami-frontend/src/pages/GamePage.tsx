import { useMemo, useState } from 'react';
import type {
  CardInstance,
  MeldInput,
  MeldType,
  PlayerGameView,
  Rank,
} from '../types/game';
import { CardBack, CardFace } from '../components/CardView';
import { MeldView } from '../components/MeldView';
import { RANK_OPTIONS } from '../utils/cards';

interface Props {
  view: PlayerGameView;
  displayName: string;
  error?: string | null;
  onDealerDiscard: (cardId: string) => void;
  onDraw: (source: 'pile' | 'discard') => void;
  onLayMelds: (melds: MeldInput[]) => void;
  onAddToMeld: (meldId: string, cardId: string) => void;
  onReplaceJoker: (meldId: string, cardId: string) => void;
  onDiscard: (cardId: string) => void;
  onNextRound: () => void;
  onState: () => void;
  onLeave: () => void;
}

export function GamePage({
  view,
  displayName,
  error,
  onDealerDiscard,
  onDraw,
  onLayMelds,
  onAddToMeld,
  onReplaceJoker,
  onDiscard,
  onNextRound,
  onState,
  onLeave,
}: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const [selectedMeldId, setSelectedMeldId] = useState<string | null>(null);
  const [meldType, setMeldType] = useState<MeldType>('sequence');
  const [jokerRank, setJokerRank] = useState<Rank>('A');
  const [staged, setStaged] = useState<MeldInput[]>([]);

  const names = useMemo(() => {
    const map: Record<string, string> = { [view.myPlayerId]: displayName };
    for (const o of view.opponents) map[o.playerId] = o.displayName;
    return map;
  }, [view.myPlayerId, view.opponents, displayName]);

  const stagedIds = useMemo(
    () => new Set(staged.flatMap((m) => m.cardInstanceIds)),
    [staged],
  );

  const isMyTurn = view.currentPlayerId === view.myPlayerId;
  const allows = (action: string) => isMyTurn && view.allowedActions.includes(action);

  const toggleCard = (card: CardInstance) => {
    if (stagedIds.has(card.cardInstanceId)) return;
    setSelected((prev) =>
      prev.includes(card.cardInstanceId)
        ? prev.filter((id) => id !== card.cardInstanceId)
        : [...prev, card.cardInstanceId],
    );
  };

  const selectedJokers = view.myHand.filter(
    (c) => c.joker && selected.includes(c.cardInstanceId),
  );

  const stageMeld = () => {
    const ids = selected.filter((id) => !stagedIds.has(id));
    if (ids.length < 3) return;
    const rep =
      meldType === 'sequence' && selectedJokers.length === 1
        ? { cardInstanceId: selectedJokers[0].cardInstanceId, rank: jokerRank }
        : undefined;
    setStaged((prev) => [
      ...prev,
      { type: meldType, cardInstanceIds: ids, jokerRepresentation: rep },
    ]);
    setSelected([]);
  };

  const layStaged = () => {
    if (staged.length === 0) return;
    onLayMelds(staged);
    setStaged([]);
    setSelected([]);
  };

  const discardSelected = () => {
    if (selected.length !== 1) return;
    onDiscard(selected[0]);
    setSelected([]);
  };

  const roundOver =
    view.status === 'round_complete' || view.status === 'game_complete';
  const scoresSorted = Object.entries(view.scores).sort((a, b) => a[1] - b[1]);

  return (
    <main className="min-h-screen bg-felt-dark px-3 py-4">
      <div className="mx-auto max-w-6xl space-y-3">
        <header className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cream/15 bg-felt px-4 py-3 text-cream">
          <div className="flex items-center gap-4">
            <span className="text-sm text-cream/60">
              Room {view.roomId} · Round {view.roundNumber}/{view.totalRounds}
            </span>
            <span className="rounded-full bg-black/30 px-3 py-1 text-xs">
              {view.status === 'in_progress' && isMyTurn
                ? 'Your turn'
                : `Turn: ${names[view.currentPlayerId ?? ''] ?? '—'}`}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-cream/60">
              {view.hasOpened ? 'Opened' : 'Not opened'} · min {view.openingMinimum} · live{' '}
              {view.discardThreshold}
            </span>
            <button
              type="button"
              onClick={onState}
              className="rounded border border-cream/25 px-2 py-1 hover:bg-white/5"
            >
              Sync
            </button>
            <button
              type="button"
              onClick={onLeave}
              className="text-cream/60 hover:text-cream"
            >
              Leave
            </button>
          </div>
        </header>

        {error && (
          <p className="rounded-lg bg-red-500/20 px-4 py-2 text-sm text-red-100">
            {error}
          </p>
        )}

        <section className="flex flex-wrap gap-2">
          {view.opponents.map((o) => (
            <div
              key={o.playerId}
              className={`rounded-lg border px-3 py-2 text-xs ${
                view.currentPlayerId === o.playerId
                  ? 'border-amber-400 bg-amber-400/10'
                  : 'border-cream/15 bg-felt'
              }`}
            >
              <div className="font-semibold text-cream">{o.displayName}</div>
              <div className="text-cream/60">
                {o.handCount} cards · {o.score} pts {o.hasOpened ? '· open' : ''}
              </div>
              <div className={o.connected ? 'text-emerald-300' : 'text-red-300'}>
                {o.connected ? 'online' : 'offline'}
              </div>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border-4 border-cream/40 bg-felt p-4 shadow-inner">
          <div className="flex flex-wrap items-start gap-4">
            <div className="flex flex-col items-center gap-1">
              <div className="relative">
                <CardBack deckId="A" size="md" />
                <span className="absolute -bottom-1 -right-1 rounded bg-black/70 px-1 text-[10px] text-cream">
                  {view.drawPileCount}
                </span>
              </div>
              <span className="text-[10px] uppercase text-cream/60">Draw</span>
            </div>

            <div className="flex flex-col items-center gap-1">
              {view.discardPileTop ? (
                <CardFace card={view.discardPileTop} size="md" />
              ) : (
                <div className="flex h-[4.25rem] w-12 items-center justify-center rounded-md border border-dashed border-cream/30 text-[10px] text-cream/40">
                  empty
                </div>
              )}
              <span className="text-[10px] uppercase text-cream/60">
                Discard ({view.discardPileCount})
              </span>
            </div>

            <div className="flex-1">
              <p className="mb-2 text-[10px] uppercase tracking-wider text-cream/50">
                Table
              </p>
              {view.tableMelds.length === 0 ? (
                <p className="text-sm text-cream/40">No melds on the table yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {view.tableMelds.map((m) => (
                    <MeldView
                      key={m.meldId}
                      meld={m}
                      selected={selectedMeldId === m.meldId}
                      onClick={() =>
                        setSelectedMeldId((cur) =>
                          cur === m.meldId ? null : m.meldId,
                        )
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {staged.length > 0 && (
          <section className="rounded-lg border border-amber-400/40 bg-amber-400/5 px-3 py-2">
            <p className="text-xs uppercase tracking-wider text-amber-300">
              Staged melds (not laid yet)
            </p>
            <div className="mt-1 flex flex-wrap gap-2 text-xs text-cream/80">
              {staged.map((m, i) => (
                <span
                  key={i}
                  className="rounded bg-black/30 px-2 py-1"
                >
                  {m.type}: {m.cardInstanceIds.length} cards{' '}
                  <button
                    type="button"
                    className="ml-1 text-red-300 hover:text-red-200"
                    onClick={() =>
                      setStaged((prev) => prev.filter((_, idx) => idx !== i))
                    }
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-xl border border-cream/15 bg-felt p-3">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-cream/70">
            <span className="uppercase tracking-wider text-cream/50">
              Your hand ({view.myHand.length})
            </span>
            <span className="text-cream/40">· {displayName}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {view.myHand.map((card) => (
              <CardFace
                key={card.cardInstanceId}
                card={card}
                size="lg"
                selected={selected.includes(card.cardInstanceId)}
                disabled={stagedIds.has(card.cardInstanceId)}
                onClick={() => toggleCard(card)}
              />
            ))}
          </div>
        </section>

        <section className="flex flex-wrap items-center gap-2 rounded-xl border border-cream/15 bg-felt p-3">
          {allows('dealer_discard') && (
            <button
              type="button"
              disabled={selected.length !== 1}
              onClick={() => {
                onDealerDiscard(selected[0]);
                setSelected([]);
              }}
              className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-felt-dark disabled:opacity-40"
            >
              Discard to start round
            </button>
          )}

          {allows('draw_from_pile') && (
            <button
              type="button"
              onClick={() => onDraw('pile')}
              className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-felt-dark hover:bg-amber-400"
            >
              Draw from pile
            </button>
          )}
          {allows('draw_from_discard') && (
            <button
              type="button"
              onClick={() => onDraw('discard')}
              className="rounded-lg border border-amber-400 px-4 py-2 text-sm font-semibold text-amber-300 hover:bg-amber-400/10"
            >
              Take discard
            </button>
          )}

          {allows('layout_melds') && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={meldType}
                onChange={(e) => setMeldType(e.target.value as MeldType)}
                className="rounded-lg border border-cream/25 bg-black/30 px-2 py-1.5 text-sm text-cream"
              >
                <option value="sequence">Sequence</option>
                <option value="group">Group</option>
              </select>
              {meldType === 'sequence' && selectedJokers.length === 1 && (
                <select
                  value={jokerRank}
                  onChange={(e) => setJokerRank(e.target.value as Rank)}
                  className="rounded-lg border border-cream/25 bg-black/30 px-2 py-1.5 text-sm text-cream"
                  title="Joker represents"
                >
                  {RANK_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      Joker = {r}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                disabled={selected.length < 3}
                onClick={stageMeld}
                className="rounded-lg border border-cream/30 px-3 py-2 text-sm text-cream hover:bg-white/5 disabled:opacity-40"
              >
                Stage meld ({selected.length})
              </button>
              <button
                type="button"
                disabled={staged.length === 0}
                onClick={layStaged}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-felt-dark hover:bg-emerald-400 disabled:opacity-40"
              >
                Lay staged melds
              </button>
            </div>
          )}

          {allows('add_to_meld') && (
            <button
              type="button"
              disabled={selected.length !== 1 || !selectedMeldId}
              onClick={() => {
                if (selectedMeldId && selected.length === 1) {
                  onAddToMeld(selectedMeldId, selected[0]);
                  setSelected([]);
                }
              }}
              className="rounded-lg border border-cream/30 px-3 py-2 text-sm text-cream hover:bg-white/5 disabled:opacity-40"
            >
              Add to selected meld
            </button>
          )}
          {allows('replace_joker') && (
            <button
              type="button"
              disabled={selected.length !== 1 || !selectedMeldId}
              onClick={() => {
                if (selectedMeldId && selected.length === 1) {
                  onReplaceJoker(selectedMeldId, selected[0]);
                  setSelected([]);
                }
              }}
              className="rounded-lg border border-cream/30 px-3 py-2 text-sm text-cream hover:bg-white/5 disabled:opacity-40"
            >
              Replace joker
            </button>
          )}

          {allows('discard') && (
            <button
              type="button"
              disabled={selected.length !== 1 || staged.length > 0}
              onClick={discardSelected}
              className="rounded-lg bg-rose-500 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-400 disabled:opacity-40"
            >
              Discard
            </button>
          )}

          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => setSelected([])}
              className="text-xs text-cream/50 hover:text-cream"
            >
              Clear selection
            </button>
          )}
          {selectedMeldId && (
            <span className="text-xs text-amber-300">
              Table meld selected
            </span>
          )}
        </section>

        {roundOver && (
          <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-md rounded-2xl border border-cream/20 bg-felt p-6 text-cream shadow-2xl">
              <h2 className="text-xl font-bold">
                {view.status === 'game_complete'
                  ? 'Game complete'
                  : `Round ${view.roundNumber} complete`}
              </h2>
              <ul className="mt-4 space-y-1 text-sm">
                {scoresSorted.map(([playerId, score]) => (
                  <li
                    key={playerId}
                    className={`flex justify-between rounded px-2 py-1 ${
                      view.winnerPlayerIds.includes(playerId)
                        ? 'bg-amber-400/20 text-amber-200'
                        : ''
                    }`}
                  >
                    <span>
                      {names[playerId] ?? playerId}
                      {view.winnerPlayerIds.includes(playerId) ? ' ★' : ''}
                    </span>
                    <span>{score} pts</span>
                  </li>
                ))}
              </ul>
              {view.status === 'round_complete' ? (
                <button
                  type="button"
                  onClick={onNextRound}
                  className="mt-5 w-full rounded-lg bg-amber-500 px-4 py-2 font-semibold text-felt-dark hover:bg-amber-400"
                >
                  Next round
                </button>
              ) : (
                <p className="mt-5 text-center text-sm text-cream/70">
                  Lowest score wins. Thanks for playing!
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
