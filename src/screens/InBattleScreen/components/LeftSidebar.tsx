import { BackArrowButton } from '../../../components/ui/buttons/ButtonWithIcon/BackArrowButton';
import { ResignButton } from '../../../components/ui/buttons/ButtonWithIcon/ResignButton';
import { useScreenNavigation } from '../../../contexts/ScreenNavigationContext';

export type LeftSidebarProps = {
  turnNo: number | undefined;
  needToBeResignDisplayed: boolean;
  needToBeBackArrowDisplayed: boolean;
  onClickResign: () => void;
};

export function LeftSidebar({
  turnNo,
  needToBeResignDisplayed,
  needToBeBackArrowDisplayed,
  onClickResign,
}: LeftSidebarProps) {
  const { goBack } = useScreenNavigation();

  return (
    <>
      {<h6>{`${typeof turnNo === 'number' ? `Turn ${turnNo + 1}` : ' '}`}</h6>}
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
