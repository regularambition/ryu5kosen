import { getDatabase } from 'firebase-admin/database';
import { onCall } from 'firebase-functions/https';
import { getUnauthenticatedError } from '../../hidden';
import {
  region,
  databasePaths,
  PrivateRoomIdValidator,
  databaseColumns,
} from '../../shared';
import type { ReservePrivateRoomResponse } from '../../shared';
import { logger } from 'firebase-functions';
import {
  PRIVATE_ROOM_ENTRANCE_RECEPTION_DURATION_MS,
  PrivateRoomReservation,
} from '../../shared/database/types/privateRoomReservations';

function getReservationRootRef() {
  return getDatabase().ref(databasePaths.privateRoomReservations.rootOfTable());
}

export const reservePrivateRoom = onCall<void>(
  { region },
  async (request): Promise<ReservePrivateRoomResponse> => {
    const uid = request.auth?.uid;

    logger.info(`${uid}がプライベートマッチ部屋予約処理を呼び出しました`);

    if (!uid) {
      throw getUnauthenticatedError();
    }

    const userNameRef = getDatabase().ref(databasePaths.users.userName(uid));
    const userNameSnapshot = await userNameRef.get();
    if (
      !userNameSnapshot.exists() ||
      typeof userNameSnapshot.val() !== 'string'
    ) {
      return { isSuccess: false, detail: 'ユーザー名登録状態が不正' };
    }

    const userName: string = userNameSnapshot.val();
    const reservationRootRef = getReservationRootRef();

    let retryRemaining: number = 20;
    while (retryRemaining > 0) {
      --retryRemaining;

      const randomInt: number = Math.floor(
        Math.random() * PrivateRoomIdValidator.maxPrivateRoomReservationCount(),
      );
      const roomId = PrivateRoomIdValidator.toRoomId(randomInt);

      const result = await reservationRootRef.transaction((current) => {
        const addedRecord: PrivateRoomReservation = {
          [databaseColumns.privateRoomReservations.host]: {
            [databaseColumns.privateRoomReservations.uid]: uid,
            [databaseColumns.privateRoomReservations.userName]: userName,
          },
          [databaseColumns.privateRoomReservations.expiresAt]:
            Date.now() + PRIVATE_ROOM_ENTRANCE_RECEPTION_DURATION_MS,
        };

        if (current === null) {
          return { [roomId]: addedRecord };
        }

        if (!current?.[roomId]) {
          return { ...current, [roomId]: addedRecord };
        }

        return current;
      });

      if (result.committed) {
        return { isSuccess: true, roomId: roomId };
      }
    }

    return { isSuccess: false, detail: '空き枠数不足により予約失敗' };
  },
);
