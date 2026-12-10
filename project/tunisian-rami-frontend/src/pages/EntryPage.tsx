import { useState } from 'react';

interface Props {
  storedName?: string;
  inviteCode?: string | null;
  busy?: boolean;
  error?: string | null;
  onEnter: (name: string) => void;
  onResume: () => void;
  onForget: () => void;
}

export function EntryPage({
  storedName,
  inviteCode,
  busy,
  error,
  onEnter,
  onResume,
  onForget,
}: Props) {
  const [name, setName] = useState('');

  return (
    <main className="flex min-h-screen items-center justify-center bg-felt-dark p-6">
      <div className="w-full max-w-md rounded-2xl border border-cream/20 bg-felt p-8 shadow-2xl">
        <p className="text-xs uppercase tracking-[0.3em] text-amber-300">
          Tunisian Rami
        </p>
        <h1 className="mt-2 text-3xl font-bold text-cream">Take a seat</h1>
        <p className="mt-2 text-sm text-cream/70">
          Enter a display name to play. No account needed.
        </p>

        {inviteCode && (
          <p className="mt-4 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-200">
            You're invited to room <span className="font-mono font-bold">{inviteCode}</span>.
            Enter a name and you'll join it automatically.
          </p>
        )}

        {storedName && (
          <div className="mt-6 rounded-xl border border-cream/15 bg-black/20 p-4">
            <p className="text-sm text-cream/80">Welcome back, {storedName}.</p>
            <button
              type="button"
              onClick={onResume}
              disabled={busy}
              className="mt-3 w-full rounded-lg bg-amber-500 px-4 py-2 font-medium text-felt-dark hover:bg-amber-400 disabled:opacity-50"
            >
              Continue as {storedName}
            </button>
            <button
              type="button"
              onClick={onForget}
              className="mt-2 w-full text-xs text-cream/50 hover:text-cream/80"
            >
              Use a different name
            </button>
          </div>
        )}

        <form
          className="mt-6 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) onEnter(name.trim());
          }}
        >
          <label className="block text-xs uppercase tracking-wider text-cream/60">
            Display name
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            placeholder="e.g. Ahmed"
            className="w-full rounded-lg border border-cream/20 bg-black/30 px-3 py-2 text-cream placeholder:text-cream/30 focus:border-amber-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || name.trim().length === 0}
            className="w-full rounded-lg bg-amber-500 px-4 py-2 font-semibold text-felt-dark hover:bg-amber-400 disabled:opacity-50"
          >
            {busy ? 'Entering…' : 'Enter lobby'}
          </button>
        </form>

        {error && (
          <p className="mt-4 rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-200">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
