import { useEffect, useState } from 'react';
import SidebarScreenLayout from '../../components/layouts/SidebarScreenLayout';
import ConfirmationDialog from '../../components/ui/dialogs/ConfirmationDialog/ConfirmationDialog';
import { RandomMatchWaitingEntryStatus } from '../../../functions/src/shared';
import { useScreenNavigation } from '../../contexts/ScreenNavigationContext';
import { useTime } from '../../contexts/TimeContext';
import { joinRandomMatchQueue } from '../../api/functions';
import { monitorStatus } from '../../api/monitoring';
// import { ScreenId } from '../../types/ScreenId';
import './RandomOpponentSearchingScreen.css';

function RandomOpponentSearchingScreen() {
  const { /*navigate,*/ goBack } = useScreenNavigation();
  const { currentTime } = useTime();
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const [status, setStatus] = useState<RandomMatchWaitingEntryStatus>(
    RandomMatchWaitingEntryStatus.WAITING,
  );

  const handleConfirm = async () => {
    setStatus(RandomMatchWaitingEntryStatus.CANCELLED);
    setIsConfirmationOpen(false);
  };

  const handleCancel = async () => {
    if (status !== RandomMatchWaitingEntryStatus.TIMED_OUT) {
      console.log('タイムアウト前にキャンセルが選択されました');
      // dbにある自分の待機エントリを消す処理
    }

    setIsConfirmationOpen(false);
    goBack();
  };

  const [searchId] = useState(() => crypto.randomUUID());
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const unsub = monitorStatus(searchId, (entry) => {
      setStatus(entry.status);
      setExpiresAt(entry.expiresAt);
      setNow(currentTime());
    });

    async function joinQueue() {
      try {
        const { data } = await joinRandomMatchQueue({
          searchId,
          previousSearchId: null,
        });
        console.log(data.searchId);
      } catch (error) {
        console.error('待機キューへの参加に失敗しました', error);
      }
    }

    void joinQueue();

    return () => {
      if (unsub) {
        unsub();
      }
    };
  }, [searchId, currentTime]);

  useEffect(() => {
    if (status !== RandomMatchWaitingEntryStatus.WAITING || expiresAt === null) {
      return;
    }

    const timerId = window.setInterval(() => {
      setNow(currentTime());
    }, 1_000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [status, expiresAt, currentTime]);

  const rem =
    expiresAt === null || now === null
      ? null
      : Math.max(0, Math.ceil((expiresAt - now) / 1_000));

  return (
    <SidebarScreenLayout>
      <div className="search-message">
        <h2>
          {status === RandomMatchWaitingEntryStatus.MATCHED
            ? '！！！ 対戦相手が見つかりました ！！！'
            : '対戦相手を探しています…'}
        </h2>

        {status === RandomMatchWaitingEntryStatus.WAITING && rem !== null && (
          <h6>タイムアウトまで残り{rem}秒</h6>
        )}
      </div>

      <ConfirmationDialog
        open={isConfirmationOpen}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      >
        {status === RandomMatchWaitingEntryStatus.TIMED_OUT
          ? 'タイムアウトしました。もう一度相手を探しますか？'
          : '相手を探すのを止めますか？'}
      </ConfirmationDialog>
    </SidebarScreenLayout>
  );
}

export default RandomOpponentSearchingScreen;
