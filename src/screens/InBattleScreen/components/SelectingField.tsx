import './SelectingField.css';

import PlainButton from '../../../components/ui/buttons/PlainButton/PlainButton';
import { AttackButton } from './buttons/AttackButton';
import { BeamButton } from './buttons/BeamButton';
import { ChargeButton } from './buttons/ChargeButton';
import { DefenseButton } from './buttons/DefenseButton';
import {
  BattleActions,
  SUBMISSION_DEADLINE_BUFFER_MS,
} from '../../../../functions/src/shared';
import { useTime } from '../../../contexts/TimeContext';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { startCountDownUi, toDisplayedSecond } from '../../../repetitive';
import { useCurrentMatch } from '../../../contexts/CurrentMatchContext';
import { submitSelectedAction } from '../../../api/functions';
import { ApiProcessingStatus } from '../../../types/ApiProcessingStatus';
import NotificationDialog from '../../../components/ui/dialogs/NotificationDialog/NotificationDialog';

export type SelectingFieldProps = {
  selectedAction: Exclude<BattleActions, typeof BattleActions.NOT_YET>;
  submitForciblyAt: number;
  turnNo: number | undefined;
  onCharge: () => void;
  onDefense: () => void;
  onAttack: () => void;
  onBeam: () => void;
  isReconnectGracePhase: boolean;
  graceEndsAt: number;
  alreadySubmitted: boolean;
};

function getDialogContents(
  graceEndsAt: number,
  now: number | null,
): ReadonlyArray<string> {
  const sec =
    now === null
      ? ''
      : `再接続猶予期間終了まで${toDisplayedSecond(graceEndsAt - now)}秒`;
  const res: readonly string[] = ['相手の接続が切れました', sec];
  return res;
}

export function SelectingField({
  selectedAction,
  submitForciblyAt,
  turnNo,
  onCharge,
  onDefense,
  onAttack,
  onBeam,
  isReconnectGracePhase,
  graceEndsAt,
  alreadySubmitted,
}: SelectingFieldProps) {
  const { currentTime } = useTime();
  const [now, setNow] = useState<number | null>(null);
  const { matchId, isHost } = useCurrentMatch();
  const [submitStatus, setSubmitStatus] = useState<ApiProcessingStatus>(
    ApiProcessingStatus.IDLE,
  );
  const submitLocked = useRef(false);

  async function handleSubmit() {
    if (
      submitLocked.current ||
      matchId === null ||
      turnNo === undefined ||
      alreadySubmitted
    ) {
      return;
    }

    submitLocked.current = true;
    setSubmitStatus(ApiProcessingStatus.PROCESSING);

    try {
      const { data } = await submitSelectedAction({
        matchId,
        isHost,
        turnNo,
        action: selectedAction,
        expectedSubmissionDeadline:
          submitForciblyAt + SUBMISSION_DEADLINE_BUFFER_MS,
      });

      if (data.isSuccess) {
        setSubmitStatus(ApiProcessingStatus.COMPLETED);
        return; // このターンは提出済みなのでロックを維持する
      }

      console.warn(data.detail);
    } catch (error) {
      console.error(error);
    }

    // サーバーからの拒否または通信失敗。手動で再試行できるようにする。
    submitLocked.current = false;
    setSubmitStatus(ApiProcessingStatus.IDLE);
  }

  const onSubmissionDeadline = useEffectEvent(() => {
    void handleSubmit();
  });

  const clockReady = now !== null;

  useEffect(() => {
    if (
      !clockReady ||
      matchId === null ||
      turnNo === undefined ||
      alreadySubmitted
    ) {
      return;
    }

    const serverNow = currentTime();
    if (serverNow === null) {
      return;
    }

    const delayMs = Math.max(0, submitForciblyAt - serverNow);
    const timerId = window.setTimeout(() => {
      onSubmissionDeadline();
    }, delayMs);

    return () => window.clearTimeout(timerId);
  }, [
    clockReady,
    currentTime,
    matchId,
    turnNo,
    submitForciblyAt,
    alreadySubmitted,
  ]);

  useEffect(() => {
    const timerId = startCountDownUi(() => {
      setNow(currentTime());
    });

    return () => {
      window.clearInterval(timerId);
    };
  }, [currentTime]);

  useEffect(() => {
    const shortcuts = new Map([
      ['a', onCharge],
      ['s', onDefense],
      ['k', onAttack],
      ['l', onBeam],
    ]);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        submitStatus !== ApiProcessingStatus.IDLE ||
        alreadySubmitted
      ) {
        return;
      }
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select'))
      ) {
        return;
      }

      const selectAction = shortcuts.get(event.key.toLowerCase());
      if (selectAction) {
        event.preventDefault();
        selectAction();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCharge, onDefense, onAttack, onBeam, submitStatus, alreadySubmitted]);

  const rem = now === null ? null : toDisplayedSecond(submitForciblyAt - now);

  const handleOnClick = (process: () => void) => {
    if (submitStatus !== ApiProcessingStatus.IDLE) {
      return;
    }
    process();
  };

  return (
    <>
      <div className="action-button-area">
        <ChargeButton
          onClick={() => handleOnClick(onCharge)}
          isSelected={selectedAction === BattleActions.CHARGE}
        />
        <DefenseButton
          onClick={() => handleOnClick(onDefense)}
          isSelected={selectedAction === BattleActions.DEFENSE}
        />
        <AttackButton
          onClick={() => handleOnClick(onAttack)}
          isSelected={selectedAction === BattleActions.ATTACK}
        />
        <BeamButton
          onClick={() => handleOnClick(onBeam)}
          isSelected={selectedAction === BattleActions.BEAM}
        />
      </div>
      <h6>{rem === null ? '' : `強制決定まで残り${rem}秒`}</h6>
      <PlainButton
        onClick={handleSubmit}
        disabled={submitStatus !== ApiProcessingStatus.IDLE || alreadySubmitted}
      >
        {submitStatus === ApiProcessingStatus.COMPLETED || alreadySubmitted
          ? '提出済み'
          : '決定'}
      </PlainButton>

      <NotificationDialog
        open={isReconnectGracePhase}
        contents={getDialogContents(graceEndsAt, now)}
      />
    </>
  );
}

export default SelectingField;
