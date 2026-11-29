import { onValue, ref } from 'firebase/database';
import {
  databasePaths,
  type RandomMatchWaitingEntry,
} from '../../../../functions/src/shared';
import { auth, db } from '../../../firebase';

export const monitorStatus = (
  searchId: string,
  process: (entry: RandomMatchWaitingEntry) => void,
) => {
  const user = auth.currentUser;

  if (user === null) {
    console.error('対戦相手の検索を開始できません。ユーザーが未認証です。');
    return;
  }

  const entryRef = ref(
    db,
    databasePaths.randomMatchWaitingEntries.rootOfEachUser(user.uid),
  );

  return onValue(
    entryRef,
    (snapshot) => {
      const entry = snapshot.val() as RandomMatchWaitingEntry | null;

      // 初回登録前は null、再検索の直後は前回のレコードが届くことがある。
      if (entry === null || entry.searchId !== searchId) {
        return;
      }

      process(entry);
    },
    (error) => {
      console.error('マッチング状態の購読に失敗しました', error);
    },
  );
};
