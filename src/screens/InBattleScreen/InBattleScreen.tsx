import { useEffect, useState } from 'react';
import InBattleScreenLayout from '../../components/layouts/InBattleScreenLayout';
import IntroField from './components/IntroField';
import LeftSidebar from './components/LeftSidebar';
import ManaDisplayUi from './components/ManaDisplayUi';
import RightSidebar from './components/RightSidebar';
import ScoreDisplayUi from './components/ScoreDisplayUi';
// import AfterGameField from './components/AfterGameField';
import ShowdownField from './components/ShowdownField';
import SelectingField from './components/SelectingField';
import { useCurrentMatch } from '../../contexts/CurrentMatchContext';
import {
  BattleActionChoiceValidator,
  BattleActions,
  BattlePhases,
  SUBMISSION_DEADLINE_BUFFER_MS,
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
  const myMana = isHost ? hostMana : guestMana;
  const myScore = isHost ? hostScore : guestScore;
  const opponentMana = isHost ? guestMana : hostMana;
  const opponentScore = isHost ? guestScore : hostScore;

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

  const selectActionIfValid = (
    act: Exclude<BattleActions, typeof BattleActions.NOT_YET>,
  ) => {
    if (BattleActionChoiceValidator.isValid(act, myMana)) {
      setSelectedAction(act);
    }
  };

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
          submitForciblyAt={
            room.submissionDeadline - SUBMISSION_DEADLINE_BUFFER_MS
          }
          turnNo={
            typeof latestFixedTurn?.turnNo === 'number'
              ? latestFixedTurn.turnNo + 1
              : undefined
          }
          onCharge={() => selectActionIfValid(BattleActions.CHARGE)}
          onDefense={() => selectActionIfValid(BattleActions.DEFENSE)}
          onAttack={() => selectActionIfValid(BattleActions.ATTACK)}
          onBeam={() => selectActionIfValid(BattleActions.BEAM)}
        />
      );
    } else if (room.currentPhase === BattlePhases.SHOWDOWN.name) {
      return (
        <ShowdownField
          myAction={
            isHost
              ? room.latestFixedTurn.hostAction
              : room.latestFixedTurn.guestAction
          }
          opponentAction={
            isHost
              ? room.latestFixedTurn.guestAction
              : room.latestFixedTurn.hostAction
          }
          turnWinner={room.latestFixedTurn.turnWinner}
        />
      );
    } else {
      return <></>;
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
          numberOfMana={!isManaScoreUiNeeded(room) ? undefined : opponentMana}
          isBottom={false}
        />
      }
      topRight={
        <ScoreDisplayUi
          numberOfScore={!isManaScoreUiNeeded(room) ? undefined : opponentScore}
          isBottom={false}
        />
      }
      bottomLeft={
        <ManaDisplayUi
          numberOfMana={!isManaScoreUiNeeded(room) ? undefined : myMana}
          isBottom={true}
        />
      }
      bottomRight={
        <ScoreDisplayUi
          numberOfScore={!isManaScoreUiNeeded(room) ? undefined : myScore}
          isBottom={true}
        />
      }
    >
      {getDisplayedField()}
    </InBattleScreenLayout>
  );
}

export default InBattleScreen;
