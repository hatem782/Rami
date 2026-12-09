export interface RoomPlayerView {
  playerId: string;
  displayName: string;
  ready: boolean;
  connected: boolean;
  isHost: boolean;
  seatIndex: number;
}

export type RoomStatus =
  | 'waiting'
  | 'ready'
  | 'starting'
  | 'in_progress'
  | 'finished'
  | 'cancelled'
  | 'expired';

export interface RoomConfig {
  minPlayers: number;
  maxPlayers: number;
  openingMinimum: number;
  totalRounds: number;
}

export interface Room {
  roomId: string;
  hostPlayerId: string;
  status: RoomStatus;
  config: RoomConfig;
  players: RoomPlayerView[];
  gameId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RoomView {
  roomId: string;
  hostPlayerId: string;
  status: RoomStatus;
  config: RoomConfig;
  players: RoomPlayerView[];
  gameId: string | null;
  invitationPath: string;
}
