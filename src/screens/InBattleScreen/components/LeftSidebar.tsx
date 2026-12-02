import { BackArrowButton } from '../../../components/ui/buttons/ButtonWithIcon/BackArrowButton';
import { ResignButton } from '../../../components/ui/buttons/ButtonWithIcon/ResignButton';
import { useScreenNavigation } from '../../../contexts/ScreenNavigationContext';

export type LeftSidebarProps = {
  needToBeResignDisplayed: boolean;
  needToBeBackArrowDisplayed: boolean;
  onResign: () => void;
};

export function LeftSidebar({
  needToBeResignDisplayed,
  needToBeBackArrowDisplayed,
  onResign,
}: LeftSidebarProps) {
  const { goBack } = useScreenNavigation();

  return (
    <>
      {needToBeResignDisplayed && <ResignButton onClick={onResign} />}
      {needToBeBackArrowDisplayed && (
        <BackArrowButton
          onClick={() => {
            if (needToBeBackArrowDisplayed) {
              goBack();
            }
          }}
        />
      )}
    </>
  );
}

export default LeftSidebar;
