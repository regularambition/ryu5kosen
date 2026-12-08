export const RECONNECT_STORAGE_KEY = 'ReconnectInfo';

export type ReconnectInfo = {
  matchId: string;
  isHost: boolean;
  opponentName: string;
  gameStartedAt: number;
};
