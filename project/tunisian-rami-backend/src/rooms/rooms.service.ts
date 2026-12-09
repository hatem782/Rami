import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes, randomUUID } from 'crypto';
import { GameService } from '../game/game.service';
import { PlayersService } from '../players/players.service';
import { PlayerGameView } from '../game/domain/types';
import { Room, RoomConfig, RoomView } from './rooms.types';

const DEFAULT_CONFIG: RoomConfig = {
  minPlayers: 2,
  maxPlayers: 7,
  openingMinimum: 51,
  totalRounds: 1,
};

@Injectable()
export class RoomsService {
  private readonly rooms = new Map<string, Room>();

  constructor(
    private readonly playersService: PlayersService,
    private readonly gameService: GameService,
  ) {}

  private generateRoomId(): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (;;) {
      const bytes = randomBytes(6);
      let id = '';
      for (let i = 0; i < bytes.length; i += 1) {
        id += alphabet[bytes[i] % alphabet.length];
      }
      if (!this.rooms.has(id)) return id;
    }
  }

  private normalizeConfig(partial?: Partial<RoomConfig>): RoomConfig {
    const config: RoomConfig = { ...DEFAULT_CONFIG, ...partial };
    if (config.minPlayers < 2 || config.minPlayers > 7) {
      throw new BadRequestException('invalid_min_players');
    }
    if (config.maxPlayers < config.minPlayers || config.maxPlayers > 7) {
      throw new BadRequestException('invalid_max_players');
    }
    if (![51, 71].includes(config.openingMinimum)) {
      throw new BadRequestException('invalid_opening_minimum');
    }
    if (!Number.isInteger(config.totalRounds) || config.totalRounds < 1) {
      throw new BadRequestException('invalid_total_rounds');
    }
    return config;
  }

  createRoom(hostPlayerId: string, partialConfig?: Partial<RoomConfig>): Room {
    const host = this.playersService.getByPlayerId(hostPlayerId);
    if (!host) throw new BadRequestException('invalid_session');
    const now = new Date().toISOString();
    const room: Room = {
      roomId: this.generateRoomId(),
      hostPlayerId,
      status: 'waiting',
      config: this.normalizeConfig(partialConfig),
      players: [
        {
          playerId: hostPlayerId,
          displayName: host.displayName,
          ready: false,
          connected: true,
          isHost: true,
          seatIndex: 0,
        },
      ],
      gameId: null,
      createdAt: now,
      updatedAt: now,
    };
    this.rooms.set(room.roomId, room);
    return room;
  }

  getRoom(roomId: string): Room {
    const room = this.rooms.get(roomId);
    if (!room) throw new NotFoundException('room_not_found');
    return room;
  }

  joinRoom(roomId: string, playerId: string): Room {
    const room = this.getRoom(roomId);
    if (room.status === 'in_progress' || room.status === 'starting') {
      throw new ConflictException('room_already_started');
    }
    if (room.status === 'finished' || room.status === 'cancelled') {
      throw new ConflictException('room_closed');
    }
    if (room.players.some((p) => p.playerId === playerId)) {
      return room;
    }
    if (room.players.length >= room.config.maxPlayers) {
      throw new ConflictException('room_full');
    }
    const session = this.playersService.getByPlayerId(playerId);
    if (!session) throw new BadRequestException('invalid_session');
    room.players.push({
      playerId,
      displayName: session.displayName,
      ready: false,
      connected: true,
      isHost: false,
      seatIndex: room.players.length,
    });
    this.refreshStatus(room);
    this.touch(room);
    return room;
  }

  leaveRoom(roomId: string, playerId: string): void {
    const room = this.getRoom(roomId);
    if (room.status === 'in_progress') {
      throw new ConflictException('cannot_leave_in_progress');
    }
    const index = room.players.findIndex((p) => p.playerId === playerId);
    if (index === -1) throw new ForbiddenException('not_in_room');
    const wasHost = room.hostPlayerId === playerId;
    room.players.splice(index, 1);
    room.players.forEach((p, i) => {
      p.seatIndex = i;
    });
    if (room.players.length === 0) {
      room.status = 'cancelled';
    } else if (wasHost) {
      const newHost = room.players[0];
      newHost.isHost = true;
      room.hostPlayerId = newHost.playerId;
    }
    this.refreshStatus(room);
    this.touch(room);
  }

  setReady(roomId: string, playerId: string, ready: boolean): Room {
    const room = this.getRoom(roomId);
    if (room.status === 'in_progress') {
      throw new ConflictException('room_already_started');
    }
    const player = room.players.find((p) => p.playerId === playerId);
    if (!player) throw new ForbiddenException('not_in_room');
    player.ready = Boolean(ready);
    this.refreshStatus(room);
    this.touch(room);
    return room;
  }

  setConnected(playerId: string, connected: boolean): string[] {
    const affected: string[] = [];
    for (const room of this.rooms.values()) {
      const player = room.players.find((p) => p.playerId === playerId);
      if (player && player.connected !== connected) {
        player.connected = connected;
        this.touch(room);
        affected.push(room.roomId);
      }
    }
    return affected;
  }

  startGame(
    roomId: string,
    playerId: string,
  ): { room: Room; view: PlayerGameView } {
    const room = this.getRoom(roomId);
    if (room.hostPlayerId !== playerId) {
      throw new ForbiddenException('not_host');
    }
    if (room.status === 'in_progress') {
      throw new ConflictException('room_already_started');
    }
    if (room.players.length < room.config.minPlayers) {
      throw new ConflictException('not_enough_players');
    }
    const allReady = room.players
      .filter((p) => !p.isHost)
      .every((p) => p.ready);
    if (room.players.length > 1 && !allReady) {
      throw new ConflictException('players_not_ready');
    }
    room.status = 'starting';
    const gameId = randomUUID();
    const engine = this.gameService.createGame({
      gameId,
      roomId,
      players: room.players.map((p) => ({
        playerId: p.playerId,
        displayName: p.displayName,
      })),
      openingMinimum: room.config.openingMinimum,
      totalRounds: room.config.totalRounds,
    });
    room.gameId = gameId;
    room.status = 'in_progress';
    this.touch(room);
    const engineView = engine.getPlayerView(playerId);
    const pending = engine.getState().dealerDiscardDone
      ? engineView
      : { ...engineView, allowedActions: ['dealer_discard'] };
    return { room, view: pending };
  }

  toView(room: Room): RoomView {
    return {
      roomId: room.roomId,
      hostPlayerId: room.hostPlayerId,
      status: room.status,
      config: { ...room.config },
      players: room.players.map((p) => ({ ...p })),
      gameId: room.gameId,
      invitationPath: `/join/${room.roomId}`,
    };
  }

  private refreshStatus(room: Room): void {
    if (room.status === 'in_progress' || room.status === 'starting') return;
    if (room.status === 'cancelled' || room.status === 'finished') return;
    const enoughPlayers = room.players.length >= room.config.minPlayers;
    const nonHostReady = room.players
      .filter((p) => !p.isHost)
      .every((p) => p.ready);
    room.status = enoughPlayers && nonHostReady ? 'ready' : 'waiting';
  }

  private touch(room: Room): void {
    room.updatedAt = new Date().toISOString();
  }

  listRoomsForPlayer(playerId: string): Room[] {
    return [...this.rooms.values()].filter((room) =>
      room.players.some((p) => p.playerId === playerId),
    );
  }
}
