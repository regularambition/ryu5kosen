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
import SelectingField from './components/SelectingField';
import { useCurrentMatch } from '../../contexts/CurrentMatchContext';
import {
  BattleActions,
  BattlePhases,
  type BattleRoomsPublic,
} from '../../../functions/src/shared';
import { monitorRoom } from '../../api/monitoring';

function canResign(room: BattleRoomsPublic | null) {
  return (
    room?.currentPhase === BattlePhases.SELECTING.name ||
    room?.currentPhase === BattlePhases.SHOWDOWN.name
  );
}

function isManaScoreUiNeeded(room: BattleRoomsPublic | null) {
  return (
    room?.currentPhase === BattlePhases.SELECTING.name ||
    room?.currentPhase === BattlePhases.SHOWDOWN.name ||
    room?.currentPhase === BattlePhases.FINISHED.name
  );
}

function InBattleScreen() {
  const { matchId, isHost } = useCurrentMatch();
  const [room, setRoom] = useState<BattleRoomsPublic | null>(null);
  const [selectedAction, setSelectedAction] = useState<
    Exclude<BattleActions, typeof BattleActions.NOT_YET>
  >(BattleActions.CHARGE);

  const latestFixedTurn = room?.latestFixedTurn;
  const hostMana = latestFixedTurn?.hostMana;
  const hostScore = latestFixedTurn?.hostScore;
  const guestMana = latestFixedTurn?.guestMana;
  const guestScore = latestFixedTurn?.guestScore;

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
    if (room === null) {
      return;
    }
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
    } else if (room.currentPhase === BattlePhases.SELECTING.name) {
      return (
        <SelectingField
          selectedAction={selectedAction}
          submissionDeadline={room.submissionDeadline}
          onCharge={() => setSelectedAction(BattleActions.CHARGE)}
          onDefense={() => setSelectedAction(BattleActions.DEFENSE)}
          onAttack={() => setSelectedAction(BattleActions.ATTACK)}
          onBeam={() => setSelectedAction(BattleActions.BEAM)}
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
          needToBeResignDisplayed={canResign(room)}
          onResign={() => alert('後々降参機能を実装予定')}
        />
      }
      right={<RightSidebar numberOfSpectators={undefined} />}

      // #######################################
      // #######################################
      // ##### 上のUIは対戦相手、下のUIは自分 #####
      // #######################################
      // #######################################
      topLeft={
        <ManaDisplayUi
          numberOfMana={
            !isManaScoreUiNeeded(room)
              ? undefined
              : isHost
                ? guestMana
                : hostMana
          }
          isBottom={false}
        />
      }
      topRight={
        <ScoreDisplayUi
          numberOfScore={
            !isManaScoreUiNeeded(room)
              ? undefined
              : isHost
                ? guestScore
                : hostScore
          }
          isBottom={false}
        />
      }
      bottomLeft={
        <ManaDisplayUi
          numberOfMana={
            !isManaScoreUiNeeded(room)
              ? undefined
              : isHost
                ? hostMana
                : guestMana
          }
          isBottom={true}
        />
      }
      bottomRight={
        <ScoreDisplayUi
          numberOfScore={
            !isManaScoreUiNeeded(room)
              ? undefined
              : isHost
                ? hostScore
                : guestScore
          }
          isBottom={true}
        />
      }
    >
      {getDisplayedField()}
    </InBattleScreenLayout>
  );
}

export default InBattleScreen;
