import { useEffect, useEffectEvent, useRef, useState } from 'react';
import PlainButton from '../../../components/ui/buttons/PlainButton/PlainButton';
import PlainButtonPair from '../../../components/ui/buttons/PlainButtonPair/PlainButtonPair';
import { useCurrentMatch } from '../../../contexts/CurrentMatchContext';
import { useTime } from '../../../contexts/TimeContext';
import './AfterGameField.css';
import { startCountDownUi, toDisplayedSecond } from '../../../repetitive';
import { GameWinner } from '../../../../functions/src/shared';
import FailureDialog from '../../../components/ui/dialogs/FailureDialog/FailureDialog';
import { ScreenId } from '../../../types/ScreenId';
import { useScreenNavigation } from '../../../contexts/ScreenNavigationContext';
import { ApiProcessingStatus } from '../../../types/ApiProcessingStatus';
import { declareRematchWill } from '../../../api/functions';
import { RECONNECT_STORAGE_KEY } from '../../../types/ReconnectInfo';

export type AfterGameFieldProps = {
  submissionDeadline: number;
  gameWinner: Exclude<GameWinner, typeof GameWinner.NOT_YET>;
  myName: string;
  opponentName: string;
  alreadyDispersed: boolean;
  myRematchDeclaration: boolean | undefined;
  isResignSelected: boolean;
  isCheatDetected: boolean;
  endedByDisconnect: boolean;
};

export function AfterGameField({
  submissionDeadline,
  gameWinner,
  myName,
  opponentName,
  alreadyDispersed,
  myRematchDeclaration,
  isResignSelected,
  isCheatDetected,
  endedByDisconnect,
}: AfterGameFieldProps) {
  const { matchId, isHost } = useCurrentMatch();
  const { currentTime } = useTime();
  const [now, setNow] = useState<number | null>(null);
  const { goBackTo } = useScreenNavigation();
  const [submitStatus, setSubmitStatus] = useState<ApiProcessingStatus>(
    ApiProcessingStatus.IDLE,
  );
  const submitLocked = useRef(false);

  const handleSubmit = async (isRematchHoped: boolean) => {
    const curTime = currentTime();
    if (
      submitLocked.current ||
      matchId === null ||
      typeof curTime !== 'number'
    ) {
      return;
    }

    if (submissionDeadline <= curTime) {
      return;
    }
    submitLocked.current = true;
    setSubmitStatus(ApiProcessingStatus.PROCESSING);

    try {
      const { data } = await declareRematchWill({
        matchId: matchId,
        isHost: isHost,
        isRematchHoped: isRematchHoped,
        expectedSubmissionDeadline: submissionDeadline,
      });

      if (data.isSuccess) {
        setSubmitStatus(ApiProcessingStatus.COMPLETED);
        return;
      }

      console.warn(data.detail);
    } catch (error) {
      console.error(error);
    }

    submitLocked.current = false;
    setSubmitStatus(ApiProcessingStatus.IDLE);
  };

  useEffect(() => {
    const timerId = startCountDownUi(() => {
      setNow(currentTime());
    });

    return () => {
      window.clearInterval(timerId);
    };
  }, [currentTime]);

  const rem =
    now === null || alreadyDispersed
      ? null
      : toDisplayedSecond(submissionDeadline - now);

  // 名前には使えない文字を内部的に付与することで必ず一意に識別が可能となる
  const my_name = `${myName}ゐ`;
  const opponent_name = `${opponentName}ゑ`;
  const resolvedWinner =
    gameWinner === GameWinner.DRAW
      ? ''
      : isHost === (gameWinner === GameWinner.HOST)
        ? my_name
        : opponent_name;
  const displayedWinner =
    gameWinner === GameWinner.DRAW
      ? '引き分け'
      : `${resolvedWinner.slice(0, -1)}の勝利`;

  const isDeclarationUnavailable =
    alreadyDispersed ||
    isCheatDetected ||
    endedByDisconnect ||
    submitStatus !== ApiProcessingStatus.IDLE ||
    typeof myRematchDeclaration === 'boolean' ||
    (typeof now === 'number' && submissionDeadline <= now);

  const handleLeaveThisRoom = () => {
    localStorage.removeItem(RECONNECT_STORAGE_KEY);
    goBackTo(ScreenId.TOP_MENU);
  };

  const handleLeaveThisRoomAsEffectEvent = useEffectEvent(handleLeaveThisRoom);

  useEffect(() => {
    if ((isCheatDetected || endedByDisconnect) && alreadyDispersed) {
      handleLeaveThisRoomAsEffectEvent();
    }
  }, [isCheatDetected, endedByDisconnect, alreadyDispersed]);

  return (
    <>
      <h2
        className={
          gameWinner === GameWinner.DRAW
            ? undefined
            : `${
                resolvedWinner === my_name ? 'this-client-won' : 'opponent-won'
              }`
        }
      >
        {displayedWinner}
      </h2>
      {isResignSelected && <h6>降参が選択されました</h6>}
      {isCheatDetected ? (
        <>
          <h6>チートの使用が検出されました</h6>
          <h6>{rem === null ? '' : `${rem}秒後にトップメニューへ戻ります`}</h6>
        </>
      ) : endedByDisconnect ? (
        <>
          <h6>相手の回線が切断されました</h6>
          <h6>{rem === null ? '' : `${rem}秒後にトップメニューへ戻ります`}</h6>
        </>
      ) : (
        <>
          <h6>
            {myRematchDeclaration === true
              ? '再戦を希望しました。相手の選択を待っています…'
              : myRematchDeclaration === false
                ? '解散を選択しました。'
                : '同じ相手との再戦を希望しますか？'}
          </h6>
          <h6>{rem === null ? '' : `${rem}秒後に強制解散`}</h6>
          <PlainButtonPair>
            <PlainButton
              onClick={() => handleSubmit(true)}
              disabled={isDeclarationUnavailable}
            >
              {submitStatus === ApiProcessingStatus.COMPLETED
                ? '提出済み'
                : 'Yes'}
            </PlainButton>

            <PlainButton
              onClick={() => handleSubmit(false)}
              disabled={isDeclarationUnavailable}
            >
              {submitStatus === ApiProcessingStatus.COMPLETED
                ? '提出済み'
                : 'No'}
            </PlainButton>
          </PlainButtonPair>

          <FailureDialog
            open={alreadyDispersed}
            onConfirm={handleLeaveThisRoom}
          >
            再戦が成立しませんでした。OKを押すとトップメニューへ戻ります。
          </FailureDialog>
        </>
      )}
    </>
  );
}

export default AfterGameField;
