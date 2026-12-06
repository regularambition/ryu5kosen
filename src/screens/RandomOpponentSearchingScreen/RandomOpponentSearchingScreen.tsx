import { useEffect, useState } from 'react';
import { get, ref } from 'firebase/database';
import SidebarScreenLayout from '../../components/layouts/SidebarScreenLayout';
import ConfirmationDialog from '../../components/ui/dialogs/ConfirmationDialog/ConfirmationDialog';
import {
  databasePaths,
  RandomMatchWaitingEntryStatus,
  type BattleRoomsPublic,
  type JoinRandomMatchQueueRequest,
  type RandomMatchWaitingEntry,
} from '../../../functions/src/shared';
import { useScreenNavigation } from '../../contexts/ScreenNavigationContext';
import { useCurrentMatch } from '../../contexts/CurrentMatchContext';
import { useTime } from '../../contexts/TimeContext';
import { joinRandomMatchQueue } from '../../api/functions';
import { monitorRoom, monitorStatus } from '../../api/monitoring';
import { auth, db } from '../../firebase';
import './RandomOpponentSearchingScreen.css';
import { startCountDownUi, toDisplayedSecond } from '../../repetitive';
import { cancelWaitingEntry } from '../../api/functions/randomMatchWaitingEntries/cancelWaitingEntry';
import FailureDialog from '../../components/ui/dialogs/FailureDialog/FailureDialog';
import { FirebaseError } from 'firebase/app';
import { ScreenId } from '../../types/ScreenId';
import {
  RECONNECT_STORAGE_KEY,
  type ReconnectInfo,
} from '../../types/ReconnectInfo';

function RandomOpponentSearchingScreen() {
  const { goBack, navigate } = useScreenNavigation();
  const { setCurrentMatch } = useCurrentMatch();
  const { currentTime } = useTime();
  const [search, setSearch] = useState<JoinRandomMatchQueueRequest>(() => ({
    searchId: crypto.randomUUID(),
    previousSearchId: null,
  }));
  const [entry, setEntry] = useState<RandomMatchWaitingEntry | null>(null);

  type JoinFailureInfo =
    | {
        causedByServerRejection: true;
        request: null;
      }
    | {
        causedByServerRejection: false;
        request: JoinRandomMatchQueueRequest;
      };

  const [joinFailureInfo, setJoinFailureInfo] =
    useState<JoinFailureInfo | null>(null);
  const [retryRequest, setRetryRequest] =
    useState<JoinRandomMatchQueueRequest | null>(null);

  const [now, setNow] = useState<number | null>(null);
  const currentEntry = entry?.searchId === search.searchId ? entry : null;
  const status = currentEntry?.status;
  const matchedId =
    currentEntry?.status === RandomMatchWaitingEntryStatus.MATCHED
      ? currentEntry.matchId
      : null;
  const expiresAt = currentEntry?.expiresAt ?? null;
  const isHost = currentEntry?.isHost;
  const [isCancelSelected, setIsCancelSelected] = useState(false);
  const [cancelFailed, setCancelFailed] = useState(false);
  const [isCancelProcessing, setIsCancelProcessing] = useState(false);

  const [room, setRoom] = useState<BattleRoomsPublic | null>(null);

  const retrySearch = () => {
    setJoinFailureInfo(null);
    setRetryRequest(null);
    setIsCancelSelected(false);
    setCancelFailed(false);
    setIsCancelProcessing(false);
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
      let request: JoinRandomMatchQueueRequest | null = null;

      try {
        if (retryRequest?.searchId === search.searchId) {
          request = retryRequest;
        } else {
          let previousSearchId = search.previousSearchId;

          if (previousSearchId === null && auth.currentUser) {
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

          request = { searchId: search.searchId, previousSearchId };
        }

        if (!active) {
          return;
        }

        const { data } = await joinRandomMatchQueue(request);

        if (active) {
          setJoinFailureInfo(null);

          // 購読で先に matched などを受信していたら、その状態を維持する。
          // 必ず最新の state 変数を参照したいので関数を渡して更新する。
          setEntry((observed) => {
            if (observed?.searchId === data.searchId) {
              return observed;
            }
            return data;
          });
        }
      } catch (error) {
        if (!active) {
          return;
        }

        console.error('待機キューへの参加を確認できませんでした', error);

        const rejectedByServer =
          error instanceof FirebaseError &&
          [
            'functions/unauthenticated',
            'functions/invalid-argument',
            'functions/failed-precondition',
          ].includes(error.code);

        if (request === null || rejectedByServer) {
          setJoinFailureInfo({ causedByServerRejection: true, request: null });
        } else {
          setJoinFailureInfo({ causedByServerRejection: false, request });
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
  }, [search, currentTime, retryRequest]);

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

  const attemptCancel = async () => {
    if (isCancelProcessing) {
      return;
    }

    setIsCancelProcessing(true);
    setCancelFailed(false);

    try {
      const storedId = search.searchId;

      const cancelResponse = await cancelWaitingEntry({
        searchId: search.searchId,
      });

      if (
        cancelResponse.data === null ||
        (cancelResponse.data.status ===
          RandomMatchWaitingEntryStatus.CANCELLED &&
          cancelResponse.data.searchId === storedId)
      ) {
        goBack();
      } else {
        setIsCancelSelected(false);
      }
    } catch (e) {
      console.error(e);
      setIsCancelSelected(false);
      setCancelFailed(true);
    } finally {
      setIsCancelProcessing(false);
    }
  };

  useEffect(() => {
    if (cancelFailed && status === RandomMatchWaitingEntryStatus.CANCELLED) {
      goBack();
    }
  }, [cancelFailed, status, goBack]);

  useEffect(() => {
    if (matchedId === null || typeof isHost !== 'boolean') {
      return;
    }

    const DELAY_MS = 2000;
    const timerId = window.setTimeout(() => {
      setCurrentMatch({ matchId: matchedId, isHost });
      navigate(ScreenId.IN_BATTLE);
    }, DELAY_MS);

    const unsub = monitorRoom(matchedId, (updatedRoom) => {
      setRoom(updatedRoom);
    });

    return () => {
      if (unsub) {
        unsub();
      }
      window.clearTimeout(timerId);
    };
  }, [matchedId, isHost, navigate, setCurrentMatch]);

  useEffect(() => {
    if (room === null || matchedId === null || typeof isHost !== 'boolean') {
      return;
    }

    const cur = currentTime();
    if (cur === null) {
      return;
    }

    const opponent = isHost ? room.guest : room.host;
    const reconnectInfo: ReconnectInfo = {
      matchId: matchedId,
      isHost: isHost,
      opponentName: opponent.userName,
      creationTime: cur,
    };
    localStorage.setItem(RECONNECT_STORAGE_KEY, JSON.stringify(reconnectInfo));
  }, [room, matchedId, isHost, currentTime]);

  const handleWhenFailureDialogOK = () => {
    if (joinFailureInfo === null || currentEntry !== null) {
      return;
    }

    if (joinFailureInfo.causedByServerRejection) {
      goBack();
      return;
    }

    // 新しいオブジェクトを渡すので、再送が続けて失敗した場合も再試行できる。
    setRetryRequest({ ...joinFailureInfo.request });
    setJoinFailureInfo(null);
  };

  return (
    <SidebarScreenLayout
      onBack={() => {
        if (status !== RandomMatchWaitingEntryStatus.WAITING) {
          return;
        }
        setIsCancelSelected(true);
      }}
    >
      <div className="search-message">
        <h2>
          {status === RandomMatchWaitingEntryStatus.MATCHED
            ? '！！！ 対戦相手が見つかりました ！！！'
            : '対戦相手を探しています…'}
        </h2>

        {status === RandomMatchWaitingEntryStatus.WAITING && rem !== null && (
          <h6>タイムアウトまで残り{rem}秒</h6>
        )}
        {cancelFailed && (
          <h6 role="alert">対戦相手検索の中止に失敗しました。</h6>
        )}
      </div>

      <ConfirmationDialog
        open={
          !isCancelProcessing &&
          status === RandomMatchWaitingEntryStatus.TIMED_OUT
        }
        onConfirm={retrySearch}
        onCancel={goBack}
      >
        タイムアウトしました。もう一度相手を探しますか？
      </ConfirmationDialog>

      <ConfirmationDialog
        open={
          isCancelSelected && status === RandomMatchWaitingEntryStatus.WAITING
        }
        onConfirm={attemptCancel}
        onCancel={() => {
          setIsCancelSelected(false);
        }}
      >
        対戦相手の検索を中止しますか？
      </ConfirmationDialog>

      <FailureDialog
        open={joinFailureInfo !== null && currentEntry === null}
        onConfirm={handleWhenFailureDialogOK}
      >
        {joinFailureInfo?.causedByServerRejection
          ? '対戦相手の検索を開始できませんでした。試合形式選択に戻ります。'
          : '参加結果を確認できませんでした。OKを押すと、同じ検索で参加を再試行します。'}
      </FailureDialog>
    </SidebarScreenLayout>
  );
}

export default RandomOpponentSearchingScreen;
