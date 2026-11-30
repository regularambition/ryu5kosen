import { beamIcon } from '../../../../asset_path_reference/images/player_choice';
import ButtonWithIcon from '../../../../components/ui/buttons/ButtonWithIcon/ButtonWithIcon';

type BeamButtonProps = {
  onClick: () => void;
  isSelected: boolean;
};

export function BeamButton({ onClick, isSelected }: BeamButtonProps) {
  return (
    <ButtonWithIcon
      iconSrc={beamIcon}
      ariaLabel="光線を選択"
      onClick={onClick}
      isSelectedActionButtonInBattle={isSelected}
    />
  );
}
