import { BadRequestException } from '@nestjs/common';
import { PlayersService } from './players.service';

describe('PlayersService', () => {
  let service: PlayersService;

  beforeEach(() => {
    service = new PlayersService();
  });

  it('creates a guest with a stable id and token', () => {
    const session = service.createGuest('Ahmed');
    expect(session.playerId).toBeDefined();
    expect(session.token).toHaveLength(64);
    expect(session.displayName).toBe('Ahmed');
    expect(service.restoreSession(session.token)?.playerId).toBe(
      session.playerId,
    );
    expect(service.getByPlayerId(session.playerId)?.displayName).toBe('Ahmed');
  });

  it('trims the display name and rejects empty names', () => {
    expect(service.createGuest('  Sami  ').displayName).toBe('Sami');
    expect(() => service.createGuest('   ')).toThrow(BadRequestException);
  });

  it('rejects unknown tokens', () => {
    expect(service.restoreSession('nope')).toBeUndefined();
    expect(() => service.requireSession(undefined)).toThrow(
      BadRequestException,
    );
  });

  it('issues distinct tokens for distinct guests', () => {
    const a = service.createGuest('A');
    const b = service.createGuest('B');
    expect(a.token).not.toBe(b.token);
    expect(a.playerId).not.toBe(b.playerId);
  });
});
