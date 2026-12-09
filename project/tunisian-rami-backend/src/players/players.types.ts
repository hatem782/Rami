export interface GuestSession {
  playerId: string;
  displayName: string;
  token: string;
  createdAt: string;
  lastSeenAt: string;
}

export interface GuestSessionView {
  playerId: string;
  displayName: string;
}
