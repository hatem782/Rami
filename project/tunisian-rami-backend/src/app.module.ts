import { Module } from '@nestjs/common';
import { AppConfigModule } from './config/app-config.module';
import { DatabaseModule } from './database/database.module';
import { GameModule } from './game/game.module';
import { HealthModule } from './health/health.module';
import { PlayersModule } from './players/players.module';
import { RealtimeModule } from './realtime/realtime.module';
import { RoomsModule } from './rooms/rooms.module';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    HealthModule,
    PlayersModule,
    RoomsModule,
    GameModule,
    RealtimeModule,
  ],
})
export class AppModule {}
