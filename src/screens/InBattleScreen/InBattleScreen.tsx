import { useState } from 'react';
import InBattleScreenLayout from '../../components/layouts/InBattleScreenLayout';
import IntroField from './components/IntroField';
import LeftSidebar from './components/LeftSidebar';
import ManaDisplayUi from './components/ManaDisplayUi';
import RightSidebar from './components/RightSidebar';
import ScoreDisplayUi from './components/ScoreDisplayUi';
import AfterGameField from './components/AfterGameField';

function InBattleScreen() {
  const [fieldType, setFieldType] = useState(0);

  const lsbar = (
    <LeftSidebar
      needToBeBackArrowDisplayed={true}
      needToBeResignDisplayed={true}
      onResign={() => {
        setFieldType((lastFieldType) => 1 - lastFieldType);
      }}
    />
  );

  const rsbar = <RightSidebar numberOfSpectators={3} />;

  const getDisplayedField = () => {
    if (fieldType === 0) {
      return <IntroField opponentName="sampleOpponent" />;
    } else {
      return <AfterGameField isWinnerHost={true} />;
    }
  };

  return (
    <InBattleScreenLayout
      left={lsbar}
      right={rsbar}
      topLeft={<ManaDisplayUi numberOfMana={1} isBottom={false} />}
      topRight={<ScoreDisplayUi numberOfScore={0} isBottom={false} />}
      bottomLeft={<ManaDisplayUi numberOfMana={2} isBottom={true} />}
      bottomRight={<ScoreDisplayUi numberOfScore={4} isBottom={true} />}
    >
      {getDisplayedField()}
    </InBattleScreenLayout>
  );
}

export default InBattleScreen;
