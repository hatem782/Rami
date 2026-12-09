import { useState } from 'react';
import type { RoomView } from '../types/game';

interface Props {
  room: RoomView;
  myPlayerId: string;
  error?: string | null;
  onReady: (ready: boolean) => void;
  onStart: () => void;
  onLeave: () => void;
}

export function RoomPage({
  room,
  myPlayerId,
  error,
  onReady,
  onStart,
  onLeave,
}: Props) {
  const me = room.players.find((p) => p.playerId === myPlayerId);
  const isHost = room.hostPlayerId === myPlayerId;
  const canStart =
    isHost &&
    room.players.length >= room.config.minPlayers &&
    room.players.filter((p) => !p.isHost).every((p) => p.ready);
  const [copied, setCopied] = useState(false);

  const copyInvite = async () => {
    const link = `${window.location.origin}/?join=${room.roomId}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="min-h-screen bg-felt-dark px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-5">
        <header className="rounded-2xl border border-cream/15 bg-felt p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-amber-300">
                Waiting room
              </p>
              <h1 className="text-2xl font-bold text-cream">
                Room {room.roomId}
              </h1>
            </div>
            <span className="rounded-full bg-black/30 px-3 py-1 text-xs text-cream/70">
              {room.status}
            </span>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <button
              type="button"
              onClick={copyInvite}
              className="rounded-lg border border-cream/25 px-3 py-1.5 text-cream/80 hover:bg-white/5"
            >
              {copied ? 'Link copied!' : 'Copy invite link'}
            </button>
            <span className="text-cream/50">
              {room.config.totalRounds} rounds · open at {room.config.openingMinimum}
            </span>
          </div>
        </header>

        {error && (
          <p className="rounded-lg bg-red-500/15 px-4 py-2 text-sm text-red-200">
            {error}
          </p>
        )}

        <section className="rounded-2xl border border-cream/15 bg-felt p-5">
          <h2 className="text-sm uppercase tracking-wider text-cream/60">
            Players ({room.players.length}/{room.config.maxPlayers})
          </h2>
          <ul className="mt-3 space-y-2">
            {room.players.map((p) => (
              <li
                key={p.playerId}
                className="flex items-center justify-between rounded-lg bg-black/20 px-3 py-2"
              >
                <span className="flex items-center gap-2 text-cream">
                  {p.isHost && <span title="Host">★</span>}
                  {p.displayName}
                  {p.playerId === myPlayerId && (
                    <span className="text-xs text-cream/40">(you)</span>
                  )}
                </span>
                <span className="flex items-center gap-3 text-xs">
                  <span
                    className={
                      p.connected ? 'text-emerald-300' : 'text-red-300'
                    }
                  >
                    {p.connected ? 'online' : 'offline'}
                  </span>
                  <span
                    className={
                      p.isHost || p.ready
                        ? 'text-amber-300'
                        : 'text-cream/40'
                    }
                  >
                    {p.isHost ? 'host' : p.ready ? 'ready' : 'not ready'}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-wrap gap-3">
          {me && !isHost && (
            <button
              type="button"
              onClick={() => onReady(!me.ready)}
              className={`rounded-lg px-5 py-2 font-semibold ${
                me.ready
                  ? 'bg-cream/10 text-cream hover:bg-cream/20'
                  : 'bg-amber-500 text-felt-dark hover:bg-amber-400'
              }`}
            >
              {me.ready ? 'Cancel ready' : "I'm ready"}
            </button>
          )}
          {isHost && (
            <button
              type="button"
              onClick={onStart}
              disabled={!canStart}
              className="rounded-lg bg-amber-500 px-5 py-2 font-semibold text-felt-dark hover:bg-amber-400 disabled:opacity-40"
            >
              Start game
            </button>
          )}
          <button
            type="button"
            onClick={onLeave}
            className="rounded-lg border border-cream/25 px-5 py-2 text-cream/70 hover:bg-white/5"
          >
            Leave room
          </button>
        </div>
      </div>
    </main>
  );
}
