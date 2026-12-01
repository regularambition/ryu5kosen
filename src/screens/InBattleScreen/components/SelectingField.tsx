import './SelectingField.css';

import PlainButton from '../../../components/ui/buttons/PlainButton/PlainButton';
import { AttackButton } from './buttons/AttackButton';
import { BeamButton } from './buttons/BeamButton';
import { ChargeButton } from './buttons/ChargeButton';
import { DefenseButton } from './buttons/DefenseButton';
import { BattleActions } from '../../../../functions/src/shared';
import { useTime } from '../../../contexts/TimeContext';
import { useEffect, useState } from 'react';
import { startCountDownUi, toDisplayedSecond } from '../../../repetitive';

export type SelectingFieldProps = {
  selectedAction: Exclude<BattleActions, typeof BattleActions.NOT_YET>;
  submitForciblyAt: number;
  onCharge: () => void;
  onDefense: () => void;
  onAttack: () => void;
  onBeam: () => void;
};

export function SelectingField({
  selectedAction,
  submitForciblyAt,
  onCharge,
  onDefense,
  onAttack,
  onBeam,
}: SelectingFieldProps) {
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
        event.metaKey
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
  }, [onCharge, onDefense, onAttack, onBeam]);

  const rem = now === null ? null : toDisplayedSecond(submitForciblyAt - now);

  return (
    <>
      <div className="action-button-area">
        <ChargeButton
          onClick={onCharge}
          isSelected={selectedAction === BattleActions.CHARGE}
        />
        <DefenseButton
          onClick={onDefense}
          isSelected={selectedAction === BattleActions.DEFENSE}
        />
        <AttackButton
          onClick={onAttack}
          isSelected={selectedAction === BattleActions.ATTACK}
        />
        <BeamButton
          onClick={onBeam}
          isSelected={selectedAction === BattleActions.BEAM}
        />
      </div>
      <h6>{rem === null ? '' : `強制決定まで残り${rem}秒`}</h6>
      <PlainButton onClick={() => alert('決定処理')}>決定</PlainButton>
    </>
  );
}

export default SelectingField;
