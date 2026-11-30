import './SelectingField.css';

import PlainButton from '../../../components/ui/buttons/PlainButton/PlainButton';
import { AttackButton } from './buttons/AttackButton';
import { BeamButton } from './buttons/BeamButton';
import { ChargeButton } from './buttons/ChargeButton';
import { DefenseButton } from './buttons/DefenseButton';

export type SelectingFieldProps = {
  selectedAction: 'attack' | 'beam' | 'charge' | 'defense';
};

export function SelectingField({ selectedAction }: SelectingFieldProps) {
  return (
    <>
      <div className="action-button-area">
        <ChargeButton
          onClick={() => alert('蓄積処理')}
          isSelected={selectedAction === 'charge'}
        />
        <DefenseButton
          onClick={() => alert('防御処理')}
          isSelected={selectedAction === 'defense'}
        />
        <AttackButton
          onClick={() => alert('攻撃処理')}
          isSelected={selectedAction === 'attack'}
        />
        <BeamButton
          onClick={() => alert('光線処理')}
          isSelected={selectedAction === 'beam'}
        />
      </div>
      <h6>強制決定まで残り7秒</h6>{' '}
      <PlainButton onClick={() => alert('決定処理')}>決定</PlainButton>
    </>
  );
}

export default SelectingField;
