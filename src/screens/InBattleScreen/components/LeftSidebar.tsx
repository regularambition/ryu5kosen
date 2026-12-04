import { BackArrowButton } from '../../../components/ui/buttons/ButtonWithIcon/BackArrowButton';
import { ResignButton } from '../../../components/ui/buttons/ButtonWithIcon/ResignButton';
import { useScreenNavigation } from '../../../contexts/ScreenNavigationContext';

export type LeftSidebarProps = {
  needToBeResignDisplayed: boolean;
  needToBeBackArrowDisplayed: boolean;
  onClickResign: () => void;
};

export function LeftSidebar({
  needToBeResignDisplayed,
  needToBeBackArrowDisplayed,
  onClickResign,
}: LeftSidebarProps) {
  const { goBack } = useScreenNavigation();

  return (
    <>
      {needToBeResignDisplayed && <ResignButton onClick={onClickResign} />}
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
