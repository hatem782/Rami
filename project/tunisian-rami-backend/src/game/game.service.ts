import { Injectable } from '@nestjs/common';
import {
  CreateGameOptions,
  GameEngine,
  GameRuleError,
  MeldInput,
} from './domain/game-engine';
import { PlayerGameView } from './domain/types';

@Injectable()
export class GameService {
  private readonly engines = new Map<string, GameEngine>();

  createGame(options: CreateGameOptions): GameEngine {
    const engine = GameEngine.create(options);
    this.engines.set(options.gameId, engine);
    return engine;
  }

  getEngine(gameId: string): GameEngine | undefined {
    return this.engines.get(gameId);
  }

  requireEngine(gameId: string): GameEngine {
    const engine = this.engines.get(gameId);
    if (!engine) throw new GameRuleError('game_not_found');
    return engine;
  }

  getView(gameId: string, playerId: string): PlayerGameView {
    return this.requireEngine(gameId).getPlayerView(playerId);
  }

  layoutMelds(gameId: string, playerId: string, melds: MeldInput[]) {
    return this.requireEngine(gameId).layoutMelds(playerId, melds);
  }

  getPlayerIds(gameId: string): string[] {
    return this.requireEngine(gameId).getState().playerOrder.slice();
  }

  getStateVersion(gameId: string): number {
    return this.requireEngine(gameId).getState().stateVersion;
  }

  isPlayerInGame(gameId: string, playerId: string): boolean {
    const engine = this.engines.get(gameId);
    return Boolean(engine && engine.getState().playerOrder.includes(playerId));
  }

  removeGame(gameId: string): void {
    this.engines.delete(gameId);
  }
}
