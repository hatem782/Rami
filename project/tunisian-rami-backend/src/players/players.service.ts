import { BadRequestException, Injectable } from '@nestjs/common';
import { randomBytes, randomUUID } from 'crypto';
import { GuestSession, GuestSessionView } from './players.types';

@Injectable()
export class PlayersService {
  private readonly sessionsByToken = new Map<string, GuestSession>();
  private readonly tokenByPlayerId = new Map<string, string>();

  createGuest(displayName: string): GuestSession {
    const name = (displayName ?? '').trim();
    if (name.length < 1 || name.length > 40) {
      throw new BadRequestException('display_name_invalid');
    }
    const playerId = randomUUID();
    const token = randomBytes(32).toString('hex');
    const now = new Date().toISOString();
    const session: GuestSession = {
      playerId,
      displayName: name,
      token,
      createdAt: now,
      lastSeenAt: now,
    };
    this.sessionsByToken.set(token, session);
    this.tokenByPlayerId.set(playerId, token);
    return session;
  }

  restoreSession(token: string | undefined): GuestSession | undefined {
    if (!token) return undefined;
    const session = this.sessionsByToken.get(token);
    if (!session) return undefined;
    session.lastSeenAt = new Date().toISOString();
    return session;
  }

  requireSession(token: string | undefined): GuestSession {
    const session = this.restoreSession(token);
    if (!session) throw new BadRequestException('invalid_session');
    return session;
  }

  getByPlayerId(playerId: string): GuestSession | undefined {
    const token = this.tokenByPlayerId.get(playerId);
    return token ? this.sessionsByToken.get(token) : undefined;
  }

  toView(session: GuestSession): GuestSessionView {
    return { playerId: session.playerId, displayName: session.displayName };
  }
}
