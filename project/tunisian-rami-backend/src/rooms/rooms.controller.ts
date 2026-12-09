import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { PlayersService } from '../players/players.service';
import { RoomConfig } from './rooms.types';
import { RoomsService } from './rooms.service';

@Controller('rooms')
export class RoomsController {
  constructor(
    private readonly roomsService: RoomsService,
    private readonly playersService: PlayersService,
  ) {}

  private requirePlayerId(token: string | undefined): string {
    const session = this.playersService.restoreSession(token);
    if (!session) throw new UnauthorizedException('invalid_session');
    return session.playerId;
  }

  @Post()
  create(
    @Headers('x-guest-token') token: string | undefined,
    @Body() body: { config?: Partial<RoomConfig> },
  ) {
    const playerId = this.requirePlayerId(token);
    const room = this.roomsService.createRoom(playerId, body?.config);
    return this.roomsService.toView(room);
  }

  @Get()
  mine(@Headers('x-guest-token') token: string | undefined) {
    const playerId = this.requirePlayerId(token);
    return this.roomsService
      .listRoomsForPlayer(playerId)
      .map((room) => this.roomsService.toView(room));
  }

  @Get(':roomId')
  get(@Param('roomId') roomId: string) {
    return this.roomsService.toView(this.roomsService.getRoom(roomId));
  }

  @Post(':roomId/join')
  join(
    @Headers('x-guest-token') token: string | undefined,
    @Param('roomId') roomId: string,
  ) {
    const playerId = this.requirePlayerId(token);
    return this.roomsService.toView(
      this.roomsService.joinRoom(roomId, playerId),
    );
  }

  @Post(':roomId/leave')
  leave(
    @Headers('x-guest-token') token: string | undefined,
    @Param('roomId') roomId: string,
  ) {
    const playerId = this.requirePlayerId(token);
    this.roomsService.leaveRoom(roomId, playerId);
    return { ok: true };
  }

  @Post(':roomId/ready')
  ready(
    @Headers('x-guest-token') token: string | undefined,
    @Param('roomId') roomId: string,
    @Body() body: { ready?: boolean },
  ) {
    const playerId = this.requirePlayerId(token);
    return this.roomsService.toView(
      this.roomsService.setReady(roomId, playerId, Boolean(body?.ready)),
    );
  }

  @Post(':roomId/start')
  start(
    @Headers('x-guest-token') token: string | undefined,
    @Param('roomId') roomId: string,
  ) {
    const playerId = this.requirePlayerId(token);
    const result = this.roomsService.startGame(roomId, playerId);
    return {
      room: this.roomsService.toView(result.room),
      view: result.view,
    };
  }
}
