import InBattleScreenLayout from '../../components/layouts/InBattleScreenLayout';
import LeftSidebar from './components/LeftSidebar';
import RightSidebar from './components/RightSidebar';

function InBattleScreen() {
  const lsbar = (
    <LeftSidebar
      needToBeBackArrowDisplayed={true}
      needToBeResignDisplayed={true}
    />
  );

  const rsbar = <RightSidebar numberOfSpectators={3} />;

  return (
    <InBattleScreenLayout
      left={lsbar}
      right={rsbar}
      topLeft="C1"
      topRight="C2"
      bottomLeft="E1"
      bottomRight="E2"
    >
      D
    </InBattleScreenLayout>
  );
}

export default InBattleScreen;
