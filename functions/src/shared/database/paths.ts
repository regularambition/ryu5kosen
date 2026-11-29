import { databaseColumns } from './columns';

export const databasePaths = {
  users: {
    rootOfTable: () => `${databaseColumns.users.nameOfTable}`,
    userName: (uid: string) =>
      `${databasePaths.users.rootOfTable()}/${uid}/${databaseColumns.users.userName}`,
  },

  randomMatchWaitingEntries: {
    rootOfTable: () => `${databaseColumns.randomMatchWaitingEntries.nameOfTable}`,
    rootOfEachUser: (uid: string) =>
      `${databasePaths.randomMatchWaitingEntries.rootOfTable()}/${uid}`,
    searchId: (uid: string) =>
      `${databasePaths.randomMatchWaitingEntries.rootOfEachUser(uid)}/${databaseColumns.randomMatchWaitingEntries.searchId}`,
    status: (uid: string) =>
      `${databasePaths.randomMatchWaitingEntries.rootOfEachUser(uid)}/${databaseColumns.randomMatchWaitingEntries.status}`,
    expiresAt: (uid: string) =>
      `${databasePaths.randomMatchWaitingEntries.rootOfEachUser(uid)}/${databaseColumns.randomMatchWaitingEntries.expiresAt}`,
    matchId: (uid: string) =>
      `${databasePaths.randomMatchWaitingEntries.rootOfEachUser(uid)}/${databaseColumns.randomMatchWaitingEntries.matchId}`,
  },
};
