import { useState } from 'react';
import InBattleScreenLayout from '../../components/layouts/InBattleScreenLayout';
import IntroField from './components/IntroField';
import LeftSidebar from './components/LeftSidebar';
import ManaDisplayUi from './components/ManaDisplayUi';
import RightSidebar from './components/RightSidebar';
import ScoreDisplayUi from './components/ScoreDisplayUi';
import AfterGameField from './components/AfterGameField';
import ShowdownField from './components/ShowdownField';
import {
  attackIcon,
  beamIcon,
} from '../../asset_path_reference/images/player_choice';
import SelectingField from './components/SelectingField';

function InBattleScreen() {
  const [fieldType, setFieldType] = useState(0);

  const lsbar = (
    <LeftSidebar
      needToBeBackArrowDisplayed={true}
      needToBeResignDisplayed={true}
      onResign={() => {
        setFieldType((lastFieldType) => (lastFieldType + 1) % 4);
      }}
    />
  );

  const rsbar = <RightSidebar numberOfSpectators={3} />;

  const getDisplayedField = () => {
    if (fieldType === 0) {
      return <IntroField opponentName="sampleOpponent" />;
    } else if (fieldType === 1) {
      return <AfterGameField isWinnerHost={true} />;
    } else if (fieldType === 2) {
      return <SelectingField selectedAction="attack" />;
    } else {
      return (
        <ShowdownField
          hostChoiceIconSrc={beamIcon}
          guestChoiceIconSrc={attackIcon}
        />
      );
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
