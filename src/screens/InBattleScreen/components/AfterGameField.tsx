import { useEffect, useState } from 'react';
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

export type AfterGameFieldProps = {
  submissionDeadline: number;
  gameWinner: Exclude<GameWinner, typeof GameWinner.NOT_YET>;
  myName: string;
  opponentName: string;
  alreadyDispersed: boolean;
};

export function AfterGameField({
  submissionDeadline,
  gameWinner,
  myName,
  opponentName,
  alreadyDispersed,
}: AfterGameFieldProps) {
  const { isHost } = useCurrentMatch();
  const { currentTime } = useTime();
  const [now, setNow] = useState<number | null>(null);
  const { goBackTo } = useScreenNavigation();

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
      <h6>同じ相手との再戦を希望しますか？</h6>
      <h6>{rem === null ? '' : `${rem}秒後に強制解散`}</h6>
      <PlainButtonPair>
        <PlainButton onClick={() => alert('再戦を希望する処理')}>
          Yes
        </PlainButton>

        <PlainButton onClick={() => alert('再戦を希望しない処理')}>
          No
        </PlainButton>
      </PlainButtonPair>

      <FailureDialog
        open={alreadyDispersed}
        onConfirm={() => goBackTo(ScreenId.TOP_MENU)}
      >
        再戦が成立しませんでした。OKを押すとトップメニューへ戻ります。
      </FailureDialog>
    </>
  );
}

export default AfterGameField;
