import { attackIcon } from '../../../../asset_path_reference/images/player_choice';
import ButtonWithIcon from '../../../../components/ui/buttons/ButtonWithIcon/ButtonWithIcon';

type AttackButtonProps = {
  onClick: () => void;
  isSelected: boolean;
};

export function AttackButton({ onClick, isSelected }: AttackButtonProps) {
  return (
    <ButtonWithIcon
      iconSrc={attackIcon}
      ariaLabel="攻撃を選択"
      onClick={onClick}
      isSelectedActionButtonInBattle={isSelected}
    />
  );
}
