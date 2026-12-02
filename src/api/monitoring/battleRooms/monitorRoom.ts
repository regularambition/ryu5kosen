import { onValue, ref } from 'firebase/database';
import {
  databasePaths,
  type BattleRoomsPublic,
} from '../../../../functions/src/shared';
import { auth, db } from '../../../firebase';

export const monitorRoom = (
  matchId: string,
  process: (room: BattleRoomsPublic) => void,
) => {
  const user = auth.currentUser;

  if (user === null) {
    console.error(
      '部屋のリアルタイム監視を開始できません。ユーザーが未認証です。',
    );
    return;
  }

  const entryRef = ref(db, databasePaths.battleRooms.rootOfPublic(matchId));

  return onValue(
    entryRef,
    (snapshot) => {
      const entry = snapshot.val() as BattleRoomsPublic | null;

      if (entry === null) {
        return;
      }

      process(entry);
    },
    (error) => {
      console.error('部屋のリアルタイム監視に失敗しました', error);
    },
  );
};
