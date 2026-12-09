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
import { PlayersService } from '../players/players.service';
import { RoomsService } from '../rooms/rooms.service';

interface AuthedSocket extends Socket {
  data: {
    playerId?: string;
  };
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
  ) {}

  private extractToken(client: Socket): string | undefined {
    const authToken = client.handshake?.auth?.token as string | undefined;
    if (authToken) return authToken;
    const header = client.handshake?.headers?.['x-guest-token'];
    return Array.isArray(header) ? header[0] : header;
  }

  handleConnection(client: AuthedSocket): void {
    const token = this.extractToken(client);
    const session = this.playersService.restoreSession(token);
    if (session) {
      client.data.playerId = session.playerId;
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

  private socketRoom(roomId: string): string {
    return `room:${roomId}`;
  }

  private broadcastRoom(roomId: string): void {
    try {
      const room = this.roomsService.getRoom(roomId);
      this.server
        .to(this.socketRoom(roomId))
        .emit('room:updated', this.roomsService.toView(room));
    } catch {
      this.logger.warn(`broadcast skipped; room ${roomId} not found`);
    }
  }

  private requirePlayer(client: AuthedSocket): string {
    const playerId = client.data?.playerId;
    if (!playerId) throw new Error('invalid_session');
    return playerId;
  }

  @SubscribeMessage('room:join')
  onRoomJoin(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { roomId: string },
  ) {
    const playerId = this.requirePlayer(client);
    const room = this.roomsService.joinRoom(body?.roomId, playerId);
    client.join(this.socketRoom(room.roomId));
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
    client.leave(this.socketRoom(body.roomId));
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
    this.server.to(this.socketRoom(result.room.roomId)).emit('game:started', {
      roomId: result.room.roomId,
      gameId: result.room.gameId,
    });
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
