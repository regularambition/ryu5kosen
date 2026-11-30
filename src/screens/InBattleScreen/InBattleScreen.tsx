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
      topLeft={<h6>1マナ</h6>}
      topRight={<h6>0点</h6>}
      bottomLeft={<h6>3マナ</h6>}
      bottomRight={<h6>2点</h6>}
    >
      D
    </InBattleScreenLayout>
  );
}

export default InBattleScreen;
