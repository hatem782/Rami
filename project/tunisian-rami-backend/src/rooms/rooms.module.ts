import { Module } from '@nestjs/common';
import { GameModule } from '../game/game.module';
import { PlayersModule } from '../players/players.module';
import { RoomsController } from './rooms.controller';
import { RoomsService } from './rooms.service';

@Module({
  imports: [PlayersModule, GameModule],
  controllers: [RoomsController],
  providers: [RoomsService],
  exports: [RoomsService],
})
export class RoomsModule {}
