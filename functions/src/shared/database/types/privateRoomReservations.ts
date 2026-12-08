import { databaseColumns } from '../columns';

const col = databaseColumns.privateRoomReservations;

export type PlayerInfo = {
  [col.uid]: string;
  [col.userName]: string;
};

export type PrivateRoomReservation = {
  [col.host]: PlayerInfo;
  [col.guest]?: PlayerInfo;
  [col.expiresAt]: number;
  [col.matchId]?: string;
};

export const PRIVATE_ROOM_ENTRANCE_RECEPTION_DURATION_MS = 600_000;
