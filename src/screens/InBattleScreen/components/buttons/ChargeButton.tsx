import { chargeIcon } from '../../../../asset_path_reference/images/player_choice';
import ButtonWithIcon from '../../../../components/ui/buttons/ButtonWithIcon/ButtonWithIcon';

type ChargeButtonProps = {
  onClick: () => void;
  isSelected: boolean;
};

export function ChargeButton({ onClick, isSelected }: ChargeButtonProps) {
  return (
    <ButtonWithIcon
      iconSrc={chargeIcon}
      ariaLabel="蓄積を選択"
      onClick={onClick}
      isSelectedActionButtonInBattle={isSelected}
    />
  );
}
