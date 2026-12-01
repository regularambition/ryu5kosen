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
    isHost: 'isHost',
  },

  battleRooms: {
    nameOfTable: 'battleRooms',
    private: 'private',
    pendingTurn: 'pendingTurn',
    turnNo: 'turnNo',
    hostAction: 'hostAction',
    guestAction: 'guestAction',
    public: 'public',
    host: 'host',
    guest: 'guest',
    uid: 'uid',
    userName: 'userName',
    currentPhase: 'currentPhase',
    nextPhaseAt: 'nextPhaseAt',
    latestFixedTurn: 'latestFixedTurn',
    hostMana: 'hostMana',
    guestMana: 'guestMana',
    hostScore: 'hostScore',
    guestScore: 'guestScore',
    turnWinner: 'turnWinner',
    submissionDeadline: 'submissionDeadline',
    gameWinner: 'gameWinner',
  } as const,
};
