import { useEffect, useState } from 'react';
import {
  BattleActions,
  TurnWinner,
  type FixedAction,
} from '../../../../functions/src/shared';
import {
  attackIcon,
  beamIcon,
  chargeIcon,
  defenseIcon,
} from '../../../asset_path_reference/images/player_choice';
import { useCurrentMatch } from '../../../contexts/CurrentMatchContext';
import { useTime } from '../../../contexts/TimeContext';
import './ShowdownField.css';
import { startCountDownUi, toDisplayedSecond } from '../../../repetitive';

type RoundOutcome = 'win' | 'lose' | 'draw';

function toDisplayedOutcome(
  turnWinner: TurnWinner,
  isHost: boolean,
  isMyDiv: boolean,
): RoundOutcome {
  if (turnWinner === TurnWinner.DRAW) {
    return 'draw';
  }

  let f = isHost === (turnWinner === TurnWinner.HOST);
  if (!isMyDiv) {
    f = !f;
  }
  return f ? 'win' : 'lose';
}

const iconSrcMap = new Map<FixedAction, string>([
  [BattleActions.ATTACK.name, attackIcon],
  [BattleActions.BEAM.name, beamIcon],
  [BattleActions.CHARGE.name, chargeIcon],
  [BattleActions.DEFENSE.name, defenseIcon],
]);

type ChoiceInfoDivProps = {
  action: FixedAction;
  outcome: RoundOutcome;
  isMyDiv: boolean;
};

function ChoiceInfoDiv({ action, outcome, isMyDiv }: ChoiceInfoDivProps) {
  return (
    <div className="choice-info-div">
      <h6>{outcome}</h6>
      <img
        className={`choice-info-div__image ${isMyDiv ? 'my-choice__image' : 'opponent-choice__image'}`}
        src={iconSrcMap.get(action)}
        alt=""
        draggable={false}
      />
    </div>
  );
}

export type ShowdownFieldProps = {
  myAction: FixedAction;
  opponentAction: FixedAction;
  turnWinner: TurnWinner;
  nextPhaseAt: number;
};

export function ShowdownField({
  myAction,
  opponentAction,
  turnWinner,
  nextPhaseAt,
}: ShowdownFieldProps) {
  const { isHost } = useCurrentMatch();
  const { currentTime } = useTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const timerId = startCountDownUi(() => {
      setNow(currentTime());
    });

    return () => {
      window.clearInterval(timerId);
    };
  }, [currentTime]);

  const rem = now === null ? null : toDisplayedSecond(nextPhaseAt - now);

  return (
    <>
      <h2>Showdown</h2>
      <div className="all-choice-area">
        <ChoiceInfoDiv
          action={myAction}
          outcome={toDisplayedOutcome(turnWinner, isHost, true)}
          isMyDiv={true}
        />
        <ChoiceInfoDiv
          action={opponentAction}
          outcome={toDisplayedOutcome(turnWinner, isHost, false)}
          isMyDiv={false}
        />
      </div>
      <h6>{rem === null ? '' : `${rem}秒後に次のラウンドを開始`}</h6>
    </>
  );
}

export default ShowdownField;
