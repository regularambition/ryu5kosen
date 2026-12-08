import { databaseColumns } from './columns';

export const databasePaths = {
  users: {
    rootOfTable: () => `${databaseColumns.users.nameOfTable}`,
    userName: (uid: string) =>
      `${databasePaths.users.rootOfTable()}/${uid}/${databaseColumns.users.userName}`,
  },

  randomMatchWaitingEntries: {
    rootOfTable: () =>
      `${databaseColumns.randomMatchWaitingEntries.nameOfTable}`,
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
    isHost: (uid: string) =>
      `${databasePaths.randomMatchWaitingEntries.rootOfEachUser(uid)}/${databaseColumns.randomMatchWaitingEntries.isHost}`,
  },

  battleRooms: {
    rootOfTable: () => `${databaseColumns.battleRooms.nameOfTable}`,
    rootOfRoom: (matchId: string) =>
      `${databasePaths.battleRooms.rootOfTable()}/${matchId}`,
    rootOfPrivate: (matchId: string) =>
      `${databasePaths.battleRooms.rootOfRoom(matchId)}/${databaseColumns.battleRooms.private}`,
    rootOfPublic: (matchId: string) =>
      `${databasePaths.battleRooms.rootOfRoom(matchId)}/${databaseColumns.battleRooms.public}`,
  },

  privateRoomReservations: {
    rootOfTable: () => `${databaseColumns.privateRoomReservations.nameOfTable}`,
    rootOfEachRoom: (roomId: string) =>
      `${databasePaths.privateRoomReservations.rootOfTable()}/${roomId}`,
    host: (roomId: string) =>
      `${databasePaths.privateRoomReservations.rootOfEachRoom(roomId)}/${databaseColumns.privateRoomReservations.host}`,
    guest: (roomId: string) =>
      `${databasePaths.privateRoomReservations.rootOfEachRoom(roomId)}/${databaseColumns.privateRoomReservations.guest}`,
    expiresAt: (roomId: string) =>
      `${databasePaths.privateRoomReservations.rootOfEachRoom(roomId)}/${databaseColumns.privateRoomReservations.expiresAt}`,
    matchId: (roomId: string) =>
      `${databasePaths.privateRoomReservations.rootOfEachRoom(roomId)}/${databaseColumns.privateRoomReservations.matchId}`,
  },
};
