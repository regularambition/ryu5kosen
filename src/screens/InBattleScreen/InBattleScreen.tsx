import { useEffect, useState } from 'react';
import InBattleScreenLayout from '../../components/layouts/InBattleScreenLayout';
import IntroField from './components/IntroField';
import LeftSidebar from './components/LeftSidebar';
import ManaDisplayUi from './components/ManaDisplayUi';
import RightSidebar from './components/RightSidebar';
import ScoreDisplayUi from './components/ScoreDisplayUi';
// import AfterGameField from './components/AfterGameField';
import ShowdownField from './components/ShowdownField';
import {
  attackIcon,
  beamIcon,
} from '../../asset_path_reference/images/player_choice';
// import SelectingField from './components/SelectingField';
import { useCurrentMatch } from '../../contexts/CurrentMatchContext';
import {
  BattlePhases,
  type BattleRoomsPublic,
} from '../../../functions/src/shared';
import { monitorRoom } from '../../api/monitoring';

function InBattleScreen() {
  const { matchId, isHost } = useCurrentMatch();
  const [room, setRoom] = useState<BattleRoomsPublic | null>(null);

  useEffect(() => {
    if (matchId === null) {
      return;
    }

    const unsub = monitorRoom(matchId, (updatedRoom) => {
      setRoom(updatedRoom);
    });

    return () => {
      if (unsub) {
        unsub();
      }
    };
  }, [matchId]);

  useEffect(() => {
    console.log(JSON.stringify(room, null, 2));
  }, [room]);

  const getDisplayedField = () => {
    if (room === null) {
      return <></>;
    }

    if (room.currentPhase === BattlePhases.INTRO.name) {
      const opponent = isHost ? room.guest : room.host;
      return (
        <IntroField
          opponentName={opponent.userName}
          startAt={room.nextPhaseAt}
        />
      );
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
      left={
        <LeftSidebar
          needToBeBackArrowDisplayed={false}
          needToBeResignDisplayed={true}
          onResign={() => alert('後々降参機能を実装予定')}
        />
      }
      right={<RightSidebar numberOfSpectators={undefined} />}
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
