import { API_BASE_URL, ApiError } from './httpClient';
import type {
  GuestSession,
  PlayerGameView,
  RoomConfig,
  RoomView,
} from '../types/game';

async function request<T>(
  method: string,
  path: string,
  options: { token?: string; body?: unknown } = {},
): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.token) headers['x-guest-token'] = options.token;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error(`Network error while calling ${url}`);
  }

  const contentType = res.headers.get('content-type') ?? '';
  const body = contentType.includes('application/json')
    ? await res.json()
    : await res.text();

  if (!res.ok) {
    const msg =
      typeof body === 'object' && body && 'message' in body
        ? String((body as { message: unknown }).message)
        : `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, body);
  }
  return body as T;
}

export const api = {
  createGuest: (displayName: string) =>
    request<GuestSession>('POST', '/players/guest', { body: { displayName } }),
  getMe: (token: string) =>
    request<{ playerId: string; displayName: string }>('GET', '/players/me', {
      token,
    }),
  createRoom: (token: string, config: Partial<RoomConfig>) =>
    request<RoomView>('POST', '/rooms', { token, body: { config } }),
  listRooms: (token: string) =>
    request<RoomView[]>('GET', '/rooms', { token }),
  getRoom: (roomId: string) =>
    request<RoomView>('GET', `/rooms/${roomId}`),
  joinRoom: (token: string, roomId: string) =>
    request<RoomView>('POST', `/rooms/${roomId}/join`, { token }),
  leaveRoom: (token: string, roomId: string) =>
    request<{ ok: boolean }>('POST', `/rooms/${roomId}/leave`, { token }),
  setReady: (token: string, roomId: string, ready: boolean) =>
    request<RoomView>('POST', `/rooms/${roomId}/ready`, {
      token,
      body: { ready },
    }),
  startGame: (token: string, roomId: string) =>
    request<{ room: RoomView; view: PlayerGameView }>(
      'POST',
      `/rooms/${roomId}/start`,
      { token },
    ),
  getGameView: (token: string, gameId: string) =>
    request<PlayerGameView>('GET', `/games/${gameId}`, { token }),
};
