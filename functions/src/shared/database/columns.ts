export const databaseColumns = {
  users: {
    nameOfTable: 'users',
    userName: 'userName',
  },

  randomMatchWaitingEntries: {
    nameOfTable: 'randomMatchWaitingEntries',
    searchId: 'searchId',
    status: 'status',
    expiresAt: 'expiresAt',
    matchId: 'matchId',
  },

  battleRooms: {
    nameOfTable: 'battleRooms',
    private: 'private',
    reconnectability: 'reconnectability',
    pendingTurn: 'pendingTurn',
    turnNo: 'turnNo',
    public: 'public',
    host: 'host',
    guest: 'guest',
    uid: 'uid',
    userName: 'userName',
    phase: 'phase',
    startNextPhaseAt: 'startNextPhaseAt',
    latestFixedTurn: 'latestFixedTurn',
  },
};
