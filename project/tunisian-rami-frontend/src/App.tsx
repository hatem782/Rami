import { useEffect, useState } from 'react';
import { apiGet, API_BASE_URL } from './services/httpClient';
import { connectSocket, disconnectSocket, SOCKET_URL } from './services/socket';
import type { HealthResponse } from './types/health';

type ConnState = 'idle' | 'connecting' | 'connected' | 'error' | 'disconnected';

export default function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [socketState, setSocketState] = useState<ConnState>('connecting');
  const [pong, setPong] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiGet<HealthResponse>('/health')
      .then((data) => {
        if (!cancelled) {
          setHealth(data);
          setHealthError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setHealthError(err instanceof Error ? err.message : 'Health check failed');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const s = connectSocket();
    const onConnect = () => setSocketState('connected');
    const onDisconnect = () => setSocketState('disconnected');
    const onConnectError = (err: Error) => {
      setSocketState('error');
      setPong(`Socket error: ${err.message}`);
    };
    const onPong = (data: { at?: string; clientId?: string }) => {
      setPong(`pong at ${data.at ?? 'unknown'} (${data.clientId ?? 'unknown'})`);
    };

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('connect_error', onConnectError);
    s.on('pong', onPong);

    return () => {
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      s.off('connect_error', onConnectError);
      s.off('pong', onPong);
      disconnectSocket();
    };
  }, []);

  const sendPing = () => {
    const s = connectSocket();
    s.emit('ping');
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <p className="text-xs uppercase tracking-[0.25em] text-amber-400">Phase 1</p>
          <h1 className="mt-2 text-3xl font-bold">Tunisian Rami</h1>
          <p className="mt-2 text-slate-300">
            Frontend scaffold. Backend is authoritative; this UI only displays server state and sends
            action requests.
          </p>
        </header>

        <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
          <h2 className="font-semibold text-lg">REST Health</h2>
          <p className="text-sm text-slate-400">API: {API_BASE_URL}</p>
          {health && (
            <pre className="mt-3 text-sm text-emerald-300 bg-slate-950/60 p-3 rounded-lg overflow-auto">
              {JSON.stringify(health, null, 2)}
            </pre>
          )}
          {healthError && <p className="mt-3 text-sm text-red-400">Error: {healthError}</p>}
          {!health && !healthError && <p className="mt-3 text-sm text-slate-400">Checking...</p>}
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
          <h2 className="font-semibold text-lg">Socket.IO</h2>
          <p className="text-sm text-slate-400">WS: {SOCKET_URL}</p>
          <p className="mt-2 text-sm">
            Status: <span className="text-amber-300">{socketState}</span>
          </p>
          <button
            onClick={sendPing}
            className="mt-3 rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-amber-400 disabled:opacity-50"
            disabled={socketState !== 'connected'}
          >
            Send ping
          </button>
          {pong && <p className="mt-3 text-sm text-emerald-300">{pong}</p>}
        </section>
      </div>
    </main>
  );
}
