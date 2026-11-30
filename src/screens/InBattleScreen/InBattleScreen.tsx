import InBattleScreenLayout from '../../components/layouts/InBattleScreenLayout';
import IntroField from './components/IntroField';
import LeftSidebar from './components/LeftSidebar';
import ManaDisplayUi from './components/ManaDisplayUi';
import RightSidebar from './components/RightSidebar';
import ScoreDisplayUi from './components/ScoreDisplayUi';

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
      topLeft={<ManaDisplayUi numberOfMana={1} isBottom={false} />}
      topRight={<ScoreDisplayUi numberOfScore={0} isBottom={false} />}
      bottomLeft={<ManaDisplayUi numberOfMana={2} isBottom={true} />}
      bottomRight={<ScoreDisplayUi numberOfScore={4} isBottom={true} />}
    >
      <IntroField opponentName="sampleOpponent" />
    </InBattleScreenLayout>
  );
}

export default InBattleScreen;
