import { Module } from '@nestjs/common';
import { PlayersModule } from '../players/players.module';
import { GameController } from './game.controller';
import { GameService } from './game.service';

@Module({
  imports: [PlayersModule],
  controllers: [GameController],
  providers: [GameService],
  exports: [GameService],
})
export class GameModule {}
