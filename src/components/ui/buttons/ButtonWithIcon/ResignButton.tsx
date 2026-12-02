import ButtonWithIcon from './ButtonWithIcon';
import { resignIcon } from '../../../../asset_path_reference/images/button_icons';

type ResignButtonProps = {
  onClick: () => void;
};

export function ResignButton({ onClick }: ResignButtonProps) {
  return (
    <ButtonWithIcon
      iconSrc={resignIcon}
      ariaLabel="降参する"
      onClick={onClick}
    />
  );
}
