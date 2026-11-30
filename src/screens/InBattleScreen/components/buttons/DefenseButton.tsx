import { defenseIcon } from '../../../../asset_path_reference/images/player_choice';
import ButtonWithIcon from '../../../../components/ui/buttons/ButtonWithIcon/ButtonWithIcon';

type DefenseButtonProps = {
  onClick: () => void;
  isSelected: boolean;
};

export function DefenseButton({ onClick, isSelected }: DefenseButtonProps) {
  return (
    <ButtonWithIcon
      iconSrc={defenseIcon}
      ariaLabel="防御を選択"
      onClick={onClick}
      isSelectedActionButtonInBattle={isSelected}
    />
  );
}
