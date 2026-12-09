import { GameRuleError } from '../game/domain/game-engine';
import { GameService } from '../game/game.service';
import { PlayersService } from '../players/players.service';
import { RoomsService } from '../rooms/rooms.service';

function startedGame() {
  const playersService = new PlayersService();
  const gameService = new GameService();
  const roomsService = new RoomsService(playersService, gameService);
  const host = playersService.createGuest('Host');
  const guest = playersService.createGuest('Guest');
  const room = roomsService.createRoom(host.playerId, { totalRounds: 2 });
  roomsService.joinRoom(room.roomId, guest.playerId);
  roomsService.setReady(room.roomId, guest.playerId, true);
  const { room: started } = roomsService.startGame(room.roomId, host.playerId);
  const gameId = started.gameId as string;
  const engine = gameService.requireEngine(gameId);
  const dealerId = engine.getState().dealerPlayerId;
  const dealer = engine.getState().players.find((p) => p.playerId === dealerId);
  const discardCard = dealer.hand.find((c) => !c.joker) ?? dealer.hand[0];
  engine.dealerDiscard(dealerId, discardCard.cardInstanceId);
  return { playersService, gameService, roomsService, gameId, engine };
}

describe('API/realtime contract', () => {
  it('exposes the documented PlayerGameView fields with privacy', () => {
    const { gameService, gameId, engine } = startedGame();
    const current = engine.getState().currentPlayerId;
    const view = gameService.getView(gameId, current);
    for (const key of [
      'gameId',
      'stateVersion',
      'status',
      'turnStatus',
      'currentPlayerId',
      'myHand',
      'opponents',
      'drawPileCount',
      'discardPileTop',
      'tableMelds',
      'scores',
      'allowedActions',
    ]) {
      expect(view).toHaveProperty(key);
    }
    expect(view).not.toHaveProperty('drawPile');
    expect(view.opponents[0]).not.toHaveProperty('hand');
    expect(view.myPlayerId).toBe(current);
  });

  it('maps the documented action sequence onto the engine', () => {
    const { gameService, gameId, engine } = startedGame();
    const current = engine.getState().currentPlayerId;
    const player = engine
      .getState()
      .players.find((p) => p.playerId === current);

    const versionBefore = gameService.getStateVersion(gameId);
    gameService.requireEngine(gameId).drawFromPile(current);
    expect(gameService.getStateVersion(gameId)).toBeGreaterThan(versionBefore);
    expect(engine.getState().turnStatus).toBe('may_meld');

    const card = player.hand.find((c) => !c.joker);
    gameService.requireEngine(gameId).discard(current, card.cardInstanceId);
    expect(engine.getState().turnStatus).toBe('must_draw');
  });

  it('rejects out-of-turn actions with a stable code', () => {
    const { engine } = startedGame();
    const current = engine.getState().currentPlayerId;
    const other = engine.getState().playerOrder.find((id) => id !== current);
    try {
      engine.drawFromPile(other);
      fail('expected rejection');
    } catch (err) {
      expect(err).toBeInstanceOf(GameRuleError);
      expect((err as GameRuleError).code).toBe('not_your_turn');
    }
  });
});
