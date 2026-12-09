import { Module } from '@nestjs/common';
import { GameModule } from '../game/game.module';
import { PlayersModule } from '../players/players.module';
import { RoomsModule } from '../rooms/rooms.module';
import { RealtimeGateway } from './realtime.gateway';

@Module({
  imports: [PlayersModule, RoomsModule, GameModule],
  providers: [RealtimeGateway],
  exports: [RealtimeGateway],
})
export class RealtimeModule {}
