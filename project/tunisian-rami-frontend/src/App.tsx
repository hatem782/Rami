import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './services/api';
import {
  connectSocket,
  disconnectSocket,
  getSocket,
  setSocketToken,
} from './services/socket';
import type {
  GuestSession,
  MeldInput,
  PlayerGameView,
  RoomConfig,
  RoomView,
} from './types/game';
import { EntryPage } from './pages/EntryPage';
import { LobbyPage } from './pages/LobbyPage';
import { RoomPage } from './pages/RoomPage';
import { GamePage } from './pages/GamePage';
import { clearInviteCode, readInviteCode } from './utils/invite';

const STORAGE_KEY = 'rami.session.v1';

function readStoredSession(): GuestSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuestSession;
    if (!parsed?.token || !parsed?.playerId) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredSession(session: GuestSession | null): void {
  if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else localStorage.removeItem(STORAGE_KEY);
}

export default function App() {
  const [session, setSession] = useState<GuestSession | null>(null);
  const [stored, setStored] = useState<GuestSession | null>(() =>
    readStoredSession(),
  );
  const [room, setRoom] = useState<RoomView | null>(null);
  const [view, setView] = useState<PlayerGameView | null>(null);
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteCode, setInviteCode] = useState<string | null>(() =>
    readInviteCode(),
  );
  const autoJoinRef = useRef<string | null>(null);
  const autoResumeRef = useRef(false);

  useEffect(() => {
    if (!session) return;
    setSocketToken(session.token);
    const s = connectSocket();

    const onConnect = () => {
      setConnected(true);
      setRoom((currentRoom) => {
        if (currentRoom) s.emit('room:join', { roomId: currentRoom.roomId });
        return currentRoom;
      });
    };
    const onDisconnect = () => setConnected(false);
    const onRoomUpdated = (updated: RoomView) => setRoom(updated);
    const onGameView = (nextView: PlayerGameView) => {
      setView(nextView);
      setRoom((currentRoom) =>
        currentRoom && currentRoom.roomId === nextView.roomId
          ? { ...currentRoom, status: 'in_progress', gameId: nextView.gameId }
          : currentRoom,
      );
    };
    const onRejected = (payload: { message?: string; code?: string }) => {
      setError(payload?.message ?? payload?.code ?? 'Action rejected');
    };
    const onStarted = (payload: { roomId: string }) => {
      setRoom((currentRoom) =>
        currentRoom && currentRoom.roomId === payload.roomId
          ? { ...currentRoom, status: 'in_progress' }
          : currentRoom,
      );
    };

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('room:updated', onRoomUpdated);
    s.on('game:view', onGameView);
    s.on('game:started', onStarted);
    s.on('action:rejected', onRejected);

    return () => {
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      s.off('room:updated', onRoomUpdated);
      s.off('game:view', onGameView);
      s.off('game:started', onStarted);
      s.off('action:rejected', onRejected);
      disconnectSocket();
    };
  }, [session]);

  const finishSession = useCallback((next: GuestSession) => {
    writeStoredSession(next);
    setStored(next);
    setSession(next);
    setError(null);
  }, []);

  const handleEnter = useCallback(
    async (name: string) => {
      setBusy(true);
      setError(null);
      try {
        const guest = await api.createGuest(name);
        finishSession(guest);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not enter');
      } finally {
        setBusy(false);
      }
    },
    [finishSession],
  );

  const handleResume = useCallback(async () => {
    if (!stored) return;
    setBusy(true);
    setError(null);
    try {
      await api.getMe(stored.token);
      finishSession(stored);
    } catch {
      writeStoredSession(null);
      setStored(null);
      setError('Previous session expired. Please enter a name again.');
    } finally {
      setBusy(false);
    }
  }, [stored, finishSession]);

  const handleForget = useCallback(() => {
    writeStoredSession(null);
    setStored(null);
  }, []);

  const handleLogout = useCallback(() => {
    writeStoredSession(null);
    setStored(null);
    setSession(null);
    setRoom(null);
    setView(null);
    setSocketToken(undefined);
    disconnectSocket();
  }, []);

  const emit = useCallback((event: string, payload: unknown) => {
    getSocket().emit(event, payload);
  }, []);

  const handleCreateRoom = useCallback(
    async (config: Partial<RoomConfig>) => {
      if (!session) return;
      setBusy(true);
      setError(null);
      try {
        const created = await api.createRoom(session.token, config);
        setRoom(created);
        emit('room:join', { roomId: created.roomId });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not create room');
      } finally {
        setBusy(false);
      }
    },
    [session, emit],
  );

  const handleJoinRoom = useCallback(
    async (rawCode: string) => {
      if (!session) return;
      const code = rawCode.trim().toUpperCase();
      setBusy(true);
      setError(null);
      try {
        const joined = await api.joinRoom(session.token, code);
        setRoom(joined);
        emit('room:join', { roomId: joined.roomId });
        clearInviteCode();
        setInviteCode(null);
      } catch (err) {
        clearInviteCode();
        setError(err instanceof Error ? err.message : 'Could not join room');
      } finally {
        setBusy(false);
      }
    },
    [session, emit],
  );

  // Returning player opening an invite link: resume their stored session first.
  useEffect(() => {
    if (!inviteCode || session || !stored || busy || autoResumeRef.current) {
      return;
    }
    autoResumeRef.current = true;
    void handleResume();
  }, [inviteCode, session, stored, busy, handleResume]);

  // Once we have a session, join the invited room exactly once.
  useEffect(() => {
    if (!session || !inviteCode || room) return;
    if (autoJoinRef.current === inviteCode) return;
    autoJoinRef.current = inviteCode;
    void handleJoinRoom(inviteCode);
  }, [session, inviteCode, room, handleJoinRoom]);

  const handleReady = useCallback(
    async (ready: boolean) => {
      if (!session || !room) return;
      try {
        const updated = await api.setReady(session.token, room.roomId, ready);
        setRoom(updated);
        emit('room:ready', { roomId: room.roomId, ready });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not update ready');
      }
    },
    [session, room, emit],
  );

  const handleStart = useCallback(() => {
    if (!room) return;
    setError(null);
    emit('room:start', { roomId: room.roomId });
  }, [room, emit]);

  const handleLeave = useCallback(async () => {
    if (!session || !room) {
      setRoom(null);
      setView(null);
      return;
    }
    try {
      await api.leaveRoom(session.token, room.roomId);
    } catch {
      // ignore; we clear locally regardless
    }
    setRoom(null);
    setView(null);
  }, [session, room]);

  const handleNextRound = useCallback(() => {
    if (!view) return;
    emit('game:next_round', { gameId: view.gameId });
  }, [view, emit]);

  const handleState = useCallback(() => {
    if (!view) return;
    emit('game:state', { gameId: view.gameId });
  }, [view, emit]);

  if (!session) {
    return (
      <EntryPage
        storedName={stored?.displayName}
        inviteCode={inviteCode}
        busy={busy}
        error={error}
        onEnter={handleEnter}
        onResume={handleResume}
        onForget={handleForget}
      />
    );
  }

  const inGame =
    view &&
    (view.status === 'in_progress' ||
      view.status === 'round_complete' ||
      view.status === 'game_complete');

  if (inGame && view) {
    const gameId = view.gameId;
    return (
      <GamePage
        view={view}
        displayName={session.displayName}
        error={error}
        onDealerDiscard={(cardId) =>
          emit('game:dealer_discard', { gameId, cardInstanceId: cardId })
        }
        onDraw={(source) => emit('game:draw', { gameId, source })}
        onLayMelds={(melds: MeldInput[]) =>
          emit('game:lay_melds', { gameId, melds })
        }
        onAddToMeld={(meldId, cardId) =>
          emit('game:add_to_meld', { gameId, meldId, cardInstanceId: cardId })
        }
        onReplaceJoker={(meldId, cardId) =>
          emit('game:replace_joker', {
            gameId,
            meldId,
            cardInstanceId: cardId,
          })
        }
        onDiscard={(cardId) =>
          emit('game:discard', { gameId, cardInstanceId: cardId })
        }
        onNextRound={handleNextRound}
        onState={handleState}
        onLeave={handleLeave}
      />
    );
  }

  if (room) {
    return (
      <RoomPage
        room={room}
        myPlayerId={session.playerId}
        error={error}
        onReady={handleReady}
        onStart={handleStart}
        onLeave={handleLeave}
      />
    );
  }

  return (
    <LobbyPage
      playerName={session.displayName}
      connected={connected}
      busy={busy}
      error={error}
      initialCode={inviteCode}
      onCreate={handleCreateRoom}
      onJoin={handleJoinRoom}
      onLogout={handleLogout}
    />
  );
}
