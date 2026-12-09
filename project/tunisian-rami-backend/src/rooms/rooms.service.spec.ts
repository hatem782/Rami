import { ConflictException, ForbiddenException } from '@nestjs/common';
import { GameService } from '../game/game.service';
import { PlayersService } from '../players/players.service';
import { RoomsService } from './rooms.service';

function setup() {
  const playersService = new PlayersService();
  const gameService = new GameService();
  const roomsService = new RoomsService(playersService, gameService);
  const host = playersService.createGuest('Host');
  const guest = playersService.createGuest('Guest');
  return { playersService, gameService, roomsService, host, guest };
}

describe('RoomsService', () => {
  it('creates a room with the creator as host', () => {
    const { roomsService, host } = setup();
    const room = roomsService.createRoom(host.playerId, { totalRounds: 3 });
    expect(room.hostPlayerId).toBe(host.playerId);
    expect(room.players).toHaveLength(1);
    expect(room.players[0].isHost).toBe(true);
    expect(room.config.totalRounds).toBe(3);
    expect(room.status).toBe('waiting');
    expect(room.roomId.length).toBe(6);
  });

  it('joins a second player and toggles ready status', () => {
    const { roomsService, host, guest } = setup();
    const room = roomsService.createRoom(host.playerId);
    roomsService.joinRoom(room.roomId, guest.playerId);
    expect(room.players).toHaveLength(2);
    expect(room.status).toBe('waiting');

    roomsService.setReady(room.roomId, guest.playerId, true);
    expect(room.status).toBe('ready');
  });

  it('is idempotent for duplicate joins', () => {
    const { roomsService, host, guest } = setup();
    const room = roomsService.createRoom(host.playerId);
    roomsService.joinRoom(room.roomId, guest.playerId);
    roomsService.joinRoom(room.roomId, guest.playerId);
    expect(room.players).toHaveLength(2);
  });

  it('rejects joining a full room', () => {
    const { playersService, roomsService, host } = setup();
    const room = roomsService.createRoom(host.playerId, {
      minPlayers: 2,
      maxPlayers: 2,
    });
    const extra1 = playersService.createGuest('E1');
    roomsService.joinRoom(room.roomId, extra1.playerId);
    const extra2 = playersService.createGuest('E2');
    expect(() => roomsService.joinRoom(room.roomId, extra2.playerId)).toThrow(
      ConflictException,
    );
  });

  it('requires readiness and minimum players before starting', () => {
    const { roomsService, host, guest } = setup();
    const room = roomsService.createRoom(host.playerId);
    expect(() => roomsService.startGame(room.roomId, host.playerId)).toThrow(
      ConflictException,
    );
    roomsService.joinRoom(room.roomId, guest.playerId);
    expect(() => roomsService.startGame(room.roomId, host.playerId)).toThrow(
      ConflictException,
    );
    roomsService.setReady(room.roomId, guest.playerId, true);
    const result = roomsService.startGame(room.roomId, host.playerId);
    expect(result.room.status).toBe('in_progress');
    expect(result.room.gameId).toBeTruthy();
    expect(result.view.gameId).toBe(result.room.gameId);
  });

  it('only the host can start the game', () => {
    const { roomsService, host, guest } = setup();
    const room = roomsService.createRoom(host.playerId);
    roomsService.joinRoom(room.roomId, guest.playerId);
    roomsService.setReady(room.roomId, guest.playerId, true);
    expect(() => roomsService.startGame(room.roomId, guest.playerId)).toThrow(
      ForbiddenException,
    );
  });

  it('reassigns host when the host leaves before starting', () => {
    const { roomsService, host, guest } = setup();
    const room = roomsService.createRoom(host.playerId);
    roomsService.joinRoom(room.roomId, guest.playerId);
    roomsService.leaveRoom(room.roomId, host.playerId);
    expect(room.players).toHaveLength(1);
    expect(room.hostPlayerId).toBe(guest.playerId);
    expect(room.players[0].isHost).toBe(true);
  });

  it('cancels the room when the last player leaves', () => {
    const { roomsService, host } = setup();
    const room = roomsService.createRoom(host.playerId);
    roomsService.leaveRoom(room.roomId, host.playerId);
    expect(room.status).toBe('cancelled');
    expect(room.players).toHaveLength(0);
  });

  it('tracks connection state changes', () => {
    const { roomsService, host, guest } = setup();
    const room = roomsService.createRoom(host.playerId);
    roomsService.joinRoom(room.roomId, guest.playerId);
    const affected = roomsService.setConnected(guest.playerId, false);
    expect(affected).toContain(room.roomId);
    expect(
      room.players.find((p) => p.playerId === guest.playerId)?.connected,
    ).toBe(false);
  });
});
