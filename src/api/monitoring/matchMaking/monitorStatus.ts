import { onValue, ref } from 'firebase/database';
import {
  databasePaths,
  MatchMakingRequestStatus,
  type MatchMakingRequest,
} from '../../../../functions/src/shared';
import { auth, db } from '../../../firebase';

export const monitorStatus = (
  searchId: string,
  process: (status: MatchMakingRequestStatus) => void,
) => {
  const user = auth.currentUser;

  if (user === null) {
    console.error('対戦相手の検索を開始できません。ユーザーが未認証です。');
    return;
  }

  const requestRef = ref(
    db,
    databasePaths.matchMakingRequests.rootOfEachUser(user.uid),
  );

  return onValue(
    requestRef,
    (snapshot) => {
      const request = snapshot.val() as MatchMakingRequest | null;

      // 初回登録前は null、再検索の直後は前回のレコードが届くことがある。
      if (request === null || request.searchId !== searchId) {
        return;
      }

      process(request.status);
    },
    (error) => {
      console.error('マッチング状態の購読に失敗しました', error);
    },
  );
};
