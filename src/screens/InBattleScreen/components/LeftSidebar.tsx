import { BackArrowButton } from '../../../components/ui/buttons/ButtonWithIcon/BackArrowButton';
import { ResignButton } from '../../../components/ui/buttons/ButtonWithIcon/ResignButton';
import { useScreenNavigation } from '../../../contexts/ScreenNavigationContext';

export type LeftSidebarProps = {
  needToBeResignDisplayed: boolean;
  needToBeBackArrowDisplayed: boolean;
};

export function LeftSidebar({
  needToBeResignDisplayed,
  needToBeBackArrowDisplayed,
}: LeftSidebarProps) {
  const { goBack } = useScreenNavigation();

  return (
    <>
      {needToBeResignDisplayed && (
        <ResignButton onClick={() => alert('後で実装予定')} />
      )}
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
