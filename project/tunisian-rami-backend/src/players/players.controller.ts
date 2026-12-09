import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { IsString, Length } from 'class-validator';
import { PlayersService } from './players.service';

class CreateGuestDto {
  @IsString()
  @Length(1, 40)
  displayName!: string;
}

@Controller('players')
export class PlayersController {
  constructor(private readonly playersService: PlayersService) {}

  @Post('guest')
  createGuest(@Body() body: CreateGuestDto) {
    const session = this.playersService.createGuest(body?.displayName);
    return {
      playerId: session.playerId,
      displayName: session.displayName,
      token: session.token,
    };
  }

  @Get('me')
  me(@Headers('x-guest-token') token: string | undefined) {
    const session = this.playersService.restoreSession(token);
    if (!session) throw new UnauthorizedException('invalid_session');
    return {
      playerId: session.playerId,
      displayName: session.displayName,
    };
  }
}
