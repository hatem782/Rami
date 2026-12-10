import { useState } from 'react';
import type { RoomConfig } from '../types/game';

interface Props {
  playerName: string;
  connected: boolean;
  busy?: boolean;
  error?: string | null;
  initialCode?: string | null;
  onCreate: (config: Partial<RoomConfig>) => void;
  onJoin: (code: string) => void;
  onLogout: () => void;
}

export function LobbyPage({
  playerName,
  connected,
  busy,
  error,
  initialCode,
  onCreate,
  onJoin,
  onLogout,
}: Props) {
  const [totalRounds, setTotalRounds] = useState(3);
  const [openingMinimum, setOpeningMinimum] = useState<51 | 71>(51);
  const [code, setCode] = useState(initialCode ?? '');

  return (
    <main className="min-h-screen bg-felt-dark px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cream/15 bg-felt p-5">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-amber-300">
              Lobby
            </p>
            <h1 className="text-2xl font-bold text-cream">Salam, {playerName}</h1>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 ${
                connected
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-red-500/15 text-red-300'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  connected ? 'bg-emerald-400' : 'bg-red-400'
                }`}
              />
              {connected ? 'Connected' : 'Offline'}
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="text-cream/60 hover:text-cream"
            >
              Leave
            </button>
          </div>
        </header>

        {error && (
          <p className="rounded-lg bg-red-500/15 px-4 py-2 text-sm text-red-200">
            {error}
          </p>
        )}

        {initialCode && (
          <p className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-sm text-amber-200">
            Invitation to room <span className="font-mono font-bold">{initialCode}</span>.
            Loading it now — press Join to retry if needed.
          </p>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl border border-cream/15 bg-felt p-5">
            <h2 className="text-lg font-semibold text-cream">Create a room</h2>
            <div className="mt-4 space-y-3">
              <label className="block text-xs uppercase tracking-wider text-cream/60">
                Rounds
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={totalRounds}
                  onChange={(e) =>
                    setTotalRounds(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="mt-1 w-full rounded-lg border border-cream/20 bg-black/30 px-3 py-2 text-cream focus:border-amber-400 focus:outline-none"
                />
              </label>
              <label className="block text-xs uppercase tracking-wider text-cream/60">
                Opening minimum (man3a)
                <select
                  value={openingMinimum}
                  onChange={(e) =>
                    setOpeningMinimum(Number(e.target.value) as 51 | 71)
                  }
                  className="mt-1 w-full rounded-lg border border-cream/20 bg-black/30 px-3 py-2 text-cream focus:border-amber-400 focus:outline-none"
                >
                  <option value={51}>51</option>
                  <option value={71}>71</option>
                </select>
              </label>
              <button
                type="button"
                disabled={busy || !connected}
                onClick={() =>
                  onCreate({ totalRounds, openingMinimum, minPlayers: 2, maxPlayers: 7 })
                }
                className="w-full rounded-lg bg-amber-500 px-4 py-2 font-semibold text-felt-dark hover:bg-amber-400 disabled:opacity-50"
              >
                Create room
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-cream/15 bg-felt p-5">
            <h2 className="text-lg font-semibold text-cream">Join a room</h2>
            <form
              className="mt-4 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (code.trim()) onJoin(code.trim().toUpperCase());
              }}
            >
              <label className="block text-xs uppercase tracking-wider text-cream/60">
                Room code
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="ABC123"
                  maxLength={6}
                  className="mt-1 w-full rounded-lg border border-cream/20 bg-black/30 px-3 py-2 uppercase tracking-widest text-cream placeholder:text-cream/30 focus:border-amber-400 focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={busy || !connected || code.trim().length === 0}
                className="w-full rounded-lg border border-amber-400 px-4 py-2 font-semibold text-amber-300 hover:bg-amber-400/10 disabled:opacity-50"
              >
                Join
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
