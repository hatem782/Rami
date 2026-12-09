import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GameRuleError, MeldInput } from '../game/domain/game-engine';
import { GameService } from '../game/game.service';
import { PlayersService } from '../players/players.service';
import { RoomsService } from '../rooms/rooms.service';

interface AuthedSocket extends Socket {
  data: {
    playerId?: string;
  };
}

interface ActionPayload {
  gameId: string;
  expectedVersion?: number;
  [key: string]: unknown;
}

@WebSocketGateway({
  cors: {
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:4000',
    credentials: true,
  },
})
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly playersService: PlayersService,
    private readonly roomsService: RoomsService,
    private readonly gameService: GameService,
  ) {}

  private extractToken(client: Socket): string | undefined {
    const authToken = client.handshake?.auth?.token as string | undefined;
    if (authToken) return authToken;
    const header = client.handshake?.headers?.['x-guest-token'];
    return Array.isArray(header) ? header[0] : header;
  }

  private playerRoom(playerId: string): string {
    return `player:${playerId}`;
  }

  private tableRoom(roomId: string): string {
    return `room:${roomId}`;
  }

  handleConnection(client: AuthedSocket): void {
    const token = this.extractToken(client);
    const session = this.playersService.restoreSession(token);
    if (session) {
      client.data.playerId = session.playerId;
      client.join(this.playerRoom(session.playerId));
      const affected = this.roomsService.setConnected(session.playerId, true);
      for (const roomId of affected) this.broadcastRoom(roomId);
      client.emit('session:ready', {
        playerId: session.playerId,
        displayName: session.displayName,
      });
    }
    this.logger.log(
      `Socket connected: ${client.id} player=${client.data.playerId ?? 'anonymous'}`,
    );
  }

  handleDisconnect(client: AuthedSocket): void {
    const playerId = client.data?.playerId;
    if (playerId) {
      const affected = this.roomsService.setConnected(playerId, false);
      for (const roomId of affected) this.broadcastRoom(roomId);
    }
    this.logger.log(`Socket disconnected: ${client.id}`);
  }

  private broadcastRoom(roomId: string): void {
    try {
      const room = this.roomsService.getRoom(roomId);
      this.server
        .to(this.tableRoom(roomId))
        .emit('room:updated', this.roomsService.toView(room));
    } catch {
      this.logger.warn(`broadcast skipped; room ${roomId} not found`);
    }
  }

  private broadcastGameViews(gameId: string): void {
    if (!this.gameService.getEngine(gameId)) return;
    for (const playerId of this.gameService.getPlayerIds(gameId)) {
      this.server
        .to(this.playerRoom(playerId))
        .emit('game:view', this.gameService.getView(gameId, playerId));
    }
  }

  private requirePlayer(client: AuthedSocket): string {
    const playerId = client.data?.playerId;
    if (!playerId) throw new GameRuleError('invalid_session');
    return playerId;
  }

  private runAction(
    client: AuthedSocket,
    action: string,
    payload: ActionPayload,
    handler: (playerId: string) => void,
  ) {
    try {
      const playerId = this.requirePlayer(client);
      if (!payload?.gameId) throw new GameRuleError('missing_game_id');
      if (!this.gameService.isPlayerInGame(payload.gameId, playerId)) {
        throw new GameRuleError('not_in_game');
      }
      if (
        payload.expectedVersion != null &&
        payload.expectedVersion !==
          this.gameService.getStateVersion(payload.gameId)
      ) {
        throw new GameRuleError('stale_state');
      }
      handler(playerId);
      this.broadcastGameViews(payload.gameId);
      return { ok: true };
    } catch (err) {
      const code = err instanceof GameRuleError ? err.code : 'action_failed';
      const message = err instanceof Error ? err.message : 'action_failed';
      client.emit('action:rejected', { action, code, message });
      return { ok: false, code, message };
    }
  }

  @SubscribeMessage('game:state')
  onGameState(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() payload: ActionPayload,
  ) {
    try {
      const playerId = this.requirePlayer(client);
      if (!this.gameService.isPlayerInGame(payload.gameId, playerId)) {
        throw new GameRuleError('not_in_game');
      }
      client.emit(
        'game:view',
        this.gameService.getView(payload.gameId, playerId),
      );
      return { ok: true };
    } catch (err) {
      const code = err instanceof GameRuleError ? err.code : 'action_failed';
      return { ok: false, code };
    }
  }

  @SubscribeMessage('game:dealer_discard')
  onDealerDiscard(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() payload: ActionPayload,
  ) {
    return this.runAction(client, 'game:dealer_discard', payload, (playerId) =>
      this.gameService
        .requireEngine(payload.gameId)
        .dealerDiscard(playerId, String(payload.cardInstanceId)),
    );
  }

  @SubscribeMessage('game:draw')
  onDraw(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() payload: ActionPayload,
  ) {
    return this.runAction(client, 'game:draw', payload, (playerId) => {
      const engine = this.gameService.requireEngine(payload.gameId);
      if (payload.source === 'discard') {
        engine.drawFromDiscard(playerId);
      } else {
        engine.drawFromPile(playerId);
      }
    });
  }

  @SubscribeMessage('game:lay_melds')
  onLayMelds(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() payload: ActionPayload,
  ) {
    return this.runAction(client, 'game:lay_melds', payload, (playerId) =>
      this.gameService.layoutMelds(
        payload.gameId,
        playerId,
        payload.melds as MeldInput[],
      ),
    );
  }

  @SubscribeMessage('game:add_to_meld')
  onAddToMeld(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() payload: ActionPayload,
  ) {
    return this.runAction(client, 'game:add_to_meld', payload, (playerId) =>
      this.gameService
        .requireEngine(payload.gameId)
        .addToMeld(
          playerId,
          String(payload.meldId),
          String(payload.cardInstanceId),
        ),
    );
  }

  @SubscribeMessage('game:replace_joker')
  onReplaceJoker(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() payload: ActionPayload,
  ) {
    return this.runAction(client, 'game:replace_joker', payload, (playerId) =>
      this.gameService
        .requireEngine(payload.gameId)
        .replaceMeldJoker(
          playerId,
          String(payload.meldId),
          String(payload.cardInstanceId),
        ),
    );
  }

  @SubscribeMessage('game:discard')
  onDiscard(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() payload: ActionPayload,
  ) {
    return this.runAction(client, 'game:discard', payload, (playerId) =>
      this.gameService
        .requireEngine(payload.gameId)
        .discard(playerId, String(payload.cardInstanceId)),
    );
  }

  @SubscribeMessage('game:next_round')
  onNextRound(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() payload: ActionPayload,
  ) {
    return this.runAction(client, 'game:next_round', payload, () =>
      this.gameService.requireEngine(payload.gameId).nextRound(),
    );
  }

  @SubscribeMessage('room:join')
  onRoomJoin(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { roomId: string },
  ) {
    const playerId = this.requirePlayer(client);
    const room = this.roomsService.joinRoom(body?.roomId, playerId);
    client.join(this.tableRoom(room.roomId));
    this.broadcastRoom(room.roomId);
    return { ok: true, room: this.roomsService.toView(room) };
  }

  @SubscribeMessage('room:leave')
  onRoomLeave(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { roomId: string },
  ) {
    const playerId = this.requirePlayer(client);
    this.roomsService.leaveRoom(body?.roomId, playerId);
    client.leave(this.tableRoom(body.roomId));
    this.broadcastRoom(body.roomId);
    return { ok: true };
  }

  @SubscribeMessage('room:ready')
  onRoomReady(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { roomId: string; ready: boolean },
  ) {
    const playerId = this.requirePlayer(client);
    const room = this.roomsService.setReady(
      body?.roomId,
      playerId,
      Boolean(body?.ready),
    );
    this.broadcastRoom(room.roomId);
    return { ok: true, room: this.roomsService.toView(room) };
  }

  @SubscribeMessage('room:start')
  onRoomStart(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { roomId: string },
  ) {
    const playerId = this.requirePlayer(client);
    const result = this.roomsService.startGame(body?.roomId, playerId);
    this.broadcastRoom(result.room.roomId);
    this.server.to(this.tableRoom(result.room.roomId)).emit('game:started', {
      roomId: result.room.roomId,
      gameId: result.room.gameId,
    });
    this.broadcastGameViews(String(result.room.gameId));
    return { ok: true, room: this.roomsService.toView(result.room) };
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket) {
    return {
      event: 'pong',
      data: { ok: true, clientId: client.id, at: new Date().toISOString() },
    };
  }
}
