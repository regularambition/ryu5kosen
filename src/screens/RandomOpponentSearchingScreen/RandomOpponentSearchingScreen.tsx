import { useEffect, useState } from 'react';
import { get, ref } from 'firebase/database';
import SidebarScreenLayout from '../../components/layouts/SidebarScreenLayout';
import ConfirmationDialog from '../../components/ui/dialogs/ConfirmationDialog/ConfirmationDialog';
import {
  databasePaths,
  RandomMatchWaitingEntryStatus,
  type JoinRandomMatchQueueRequest,
  type RandomMatchWaitingEntry,
} from '../../../functions/src/shared';
import { useScreenNavigation } from '../../contexts/ScreenNavigationContext';
import { useTime } from '../../contexts/TimeContext';
import { joinRandomMatchQueue } from '../../api/functions';
import { monitorStatus } from '../../api/monitoring';
import { auth, db } from '../../firebase';
import './RandomOpponentSearchingScreen.css';
import { startCountDownUi, toDisplayedSecond } from '../../repetitive';

function RandomOpponentSearchingScreen() {
  const { goBack } = useScreenNavigation();
  const { currentTime } = useTime();
  const [search, setSearch] = useState<JoinRandomMatchQueueRequest>(() => ({
    searchId: crypto.randomUUID(),
    previousSearchId: null,
  }));
  const [entry, setEntry] = useState<RandomMatchWaitingEntry | null>(null);
  const [joinFailed, setJoinFailed] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const currentEntry = entry?.searchId === search.searchId ? entry : null;
  const status = currentEntry?.status;
  const expiresAt = currentEntry?.expiresAt ?? null;

  const retrySearch = () => {
    setJoinFailed(false);
    setSearch({
      searchId: crypto.randomUUID(),
      previousSearchId: search.searchId,
    });
  };

  useEffect(() => {
    let active = true;
    const unsub = monitorStatus(search.searchId, (updatedEntry) => {
      setEntry(updatedEntry);
      setNow(currentTime());
    });

    async function joinQueue() {
      try {
        let previousSearchId = search.previousSearchId;
        if (previousSearchId === null && auth.currentUser) {
          // No で戻ってから入り直した場合も、前回の検索 ID を引き継ぐ。
          const path = databasePaths.randomMatchWaitingEntries.searchId(
            auth.currentUser.uid,
          );
          const snapshot = await get(ref(db, path));
          const storedId: unknown = snapshot.val();
          if (storedId !== null && typeof storedId !== 'string') {
            throw new Error('保存済みの検索 ID の形式が正しくありません。');
          }
          previousSearchId = storedId;
        }
        if (active) {
          await joinRandomMatchQueue({
            searchId: search.searchId,
            previousSearchId,
          });
        }
      } catch (error) {
        console.error('待機キューへの参加に失敗しました', error);
        if (active) {
          setJoinFailed(true);
        }
      }
    }

    void joinQueue();

    return () => {
      active = false;
      if (unsub) {
        unsub();
      }
    };
  }, [search, currentTime]);

  useEffect(() => {
    if (
      status !== RandomMatchWaitingEntryStatus.WAITING ||
      expiresAt === null
    ) {
      return;
    }

    const timerId = startCountDownUi(() => {
      setNow(currentTime());
    });

    return () => {
      window.clearInterval(timerId);
    };
  }, [status, expiresAt, currentTime]);

  const rem =
    expiresAt === null || now === null
      ? null
      : toDisplayedSecond(expiresAt - now);

  return (
    <SidebarScreenLayout>
      <div className="search-message">
        {joinFailed && !currentEntry ? (
          <h2 role="alert">対戦相手の検索を開始できませんでした。</h2>
        ) : (
          <h2>
            {status === RandomMatchWaitingEntryStatus.MATCHED
              ? '！！！ 対戦相手が見つかりました ！！！'
              : '対戦相手を探しています…'}
          </h2>
        )}

        {status === RandomMatchWaitingEntryStatus.WAITING && rem !== null && (
          <h6>タイムアウトまで残り{rem}秒</h6>
        )}
      </div>

      <ConfirmationDialog
        open={status === RandomMatchWaitingEntryStatus.TIMED_OUT}
        onConfirm={retrySearch}
        onCancel={goBack}
      >
        タイムアウトしました。もう一度相手を探しますか？
      </ConfirmationDialog>
    </SidebarScreenLayout>
  );
}

export default RandomOpponentSearchingScreen;
