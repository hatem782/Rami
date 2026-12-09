import {
  Controller,
  Get,
  Headers,
  Param,
  UnauthorizedException,
} from '@nestjs/common';
import { PlayersService } from '../players/players.service';
import { GameService } from './game.service';

@Controller('games')
export class GameController {
  constructor(
    private readonly gameService: GameService,
    private readonly playersService: PlayersService,
  ) {}

  @Get(':gameId')
  getView(
    @Headers('x-guest-token') token: string | undefined,
    @Param('gameId') gameId: string,
  ) {
    const session = this.playersService.restoreSession(token);
    if (!session) throw new UnauthorizedException('invalid_session');
    if (!this.gameService.isPlayerInGame(gameId, session.playerId)) {
      throw new UnauthorizedException('not_in_game');
    }
    return this.gameService.getView(gameId, session.playerId);
  }
}
