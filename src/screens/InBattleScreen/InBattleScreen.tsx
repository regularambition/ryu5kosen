import { useEffect, useEffectEvent, useRef, useState } from 'react';
import InBattleScreenLayout from '../../components/layouts/InBattleScreenLayout';
import IntroField from './components/IntroField';
import LeftSidebar from './components/LeftSidebar';
import ManaDisplayUi from './components/ManaDisplayUi';
import RightSidebar from './components/RightSidebar';
import ScoreDisplayUi from './components/ScoreDisplayUi';
import AfterGameField from './components/AfterGameField';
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
import ConfirmationDialog from '../../components/ui/dialogs/ConfirmationDialog/ConfirmationDialog';
import { ApiProcessingStatus } from '../../types/ApiProcessingStatus';
import { resign } from '../../api/functions';
import {
  RECONNECT_STORAGE_KEY,
  type ReconnectInfo,
} from '../../types/ReconnectInfo';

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

/**
 * 各ターンの selecting フェーズ開始時点では必ず
 * charge が選択されている状態にするため
 * SelectingField を間接的に取得
 */
type TurnSelectionProps = {
  turnNo: number;
  myMana: number | undefined;
  submitForciblyAt: number;
  isReconnectGracePhase: boolean;
  graceEndsAt: number;
  alreadySubmitted: boolean;
};

function TurnSelection({
  turnNo,
  myMana,
  submitForciblyAt,
  isReconnectGracePhase,
  graceEndsAt,
  alreadySubmitted,
}: TurnSelectionProps) {
  const [selectedAction, setSelectedAction] = useState<
    Exclude<BattleActions, typeof BattleActions.NOT_YET>
  >(BattleActions.CHARGE);

  const selectActionIfValid = (
    action: Exclude<BattleActions, typeof BattleActions.NOT_YET>,
  ) => {
    if (BattleActionChoiceValidator.isValid(action, myMana)) {
      setSelectedAction(action);
    }
  };

  return (
    <SelectingField
      turnNo={turnNo}
      submitForciblyAt={submitForciblyAt}
      selectedAction={selectedAction}
      onCharge={() => selectActionIfValid(BattleActions.CHARGE)}
      onDefense={() => selectActionIfValid(BattleActions.DEFENSE)}
      onAttack={() => selectActionIfValid(BattleActions.ATTACK)}
      onBeam={() => selectActionIfValid(BattleActions.BEAM)}
      isReconnectGracePhase={isReconnectGracePhase}
      graceEndsAt={graceEndsAt}
      alreadySubmitted={alreadySubmitted}
    />
  );
}

function InBattleScreen() {
  const { matchId, isHost } = useCurrentMatch();
  const [room, setRoom] = useState<BattleRoomsPublic | null>(null);

  const latestFixedTurn = room?.latestFixedTurn;
  const hostMana = latestFixedTurn?.hostMana;
  const hostScore = latestFixedTurn?.hostScore;
  const guestMana = latestFixedTurn?.guestMana;
  const guestScore = latestFixedTurn?.guestScore;
  const myMana = isHost ? hostMana : guestMana;
  const myScore = isHost ? hostScore : guestScore;
  const opponentMana = isHost ? guestMana : hostMana;
  const opponentScore = isHost ? guestScore : hostScore;

  const [isResignDialogOpen, setIsResignDialogOpen] = useState(false);
  const [resignsubmissionStatus, setResignsubmissionStatus] =
    useState<ApiProcessingStatus>(ApiProcessingStatus.IDLE);
  const resignsubmissionLocked = useRef(false);

  const makeReconnectInfoFully = useEffectEvent(
    (updatedRoom: BattleRoomsPublic) => {
      if (matchId === null) {
        return;
      }

      const opponent = isHost ? updatedRoom.guest : updatedRoom.host;
      const reconnectInfo: ReconnectInfo = {
        matchId: matchId,
        isHost: isHost,
        opponentName: opponent.userName,
        gameStartedAt: updatedRoom.gameStartedAt,
      };
      localStorage.setItem(
        RECONNECT_STORAGE_KEY,
        JSON.stringify(reconnectInfo),
      );
    },
  );

  useEffect(() => {
    if (matchId === null) {
      return;
    }

    const unsub = monitorRoom(matchId, (updatedRoom) => {
      setRoom(updatedRoom);
      if (updatedRoom.currentPhase === BattlePhases.FINISHED.name) {
        setIsResignDialogOpen(false);
        setResignsubmissionStatus(ApiProcessingStatus.IDLE);
        resignsubmissionLocked.current = false;
      }

      const reconnectInfoJsonString: string | null = localStorage.getItem(
        RECONNECT_STORAGE_KEY,
      );
      if (typeof reconnectInfoJsonString === 'string') {
        const reconnectInfo: ReconnectInfo = JSON.parse(
          reconnectInfoJsonString,
        );
        if (updatedRoom.gameStartedAt !== reconnectInfo.gameStartedAt) {
          localStorage.setItem(
            RECONNECT_STORAGE_KEY,
            JSON.stringify({
              ...reconnectInfo,
              gameStartedAt: updatedRoom.gameStartedAt,
            }),
          );
        }
      } else {
        makeReconnectInfoFully(updatedRoom);
      }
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
    } else if (
      room.currentPhase === BattlePhases.SELECTING.name ||
      room.currentPhase === BattlePhases.RECONNECT_GRACE.name
    ) {
      const turnNo = room.latestFixedTurn.turnNo + 1;
      const myAlreadySubmitted = isHost
        ? room.host.alreadySubmitted
        : room.guest.alreadySubmitted;

      return (
        <TurnSelection
          key={turnNo}
          turnNo={turnNo}
          myMana={myMana}
          submitForciblyAt={
            room.submissionDeadline - SUBMISSION_DEADLINE_BUFFER_MS
          }
          isReconnectGracePhase={
            room.currentPhase === BattlePhases.RECONNECT_GRACE.name
          }
          graceEndsAt={room.nextPhaseAt}
          alreadySubmitted={myAlreadySubmitted}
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
          nextPhaseAt={room.nextPhaseAt}
        />
      );
    } else if (
      room.currentPhase === BattlePhases.FINISHED.name ||
      room.currentPhase === BattlePhases.DISPERSED.name
    ) {
      return (
        <AfterGameField
          gameWinner={room.gameWinner}
          myName={isHost ? room.host.userName : room.guest.userName}
          opponentName={isHost ? room.guest.userName : room.host.userName}
          submissionDeadline={room.submissionDeadline}
          alreadyDispersed={room.currentPhase === BattlePhases.DISPERSED.name}
          myRematchDeclaration={
            isHost ? room.hopeRematch?.host : room.hopeRematch?.guest
          }
          isResignSelected={room.isResignSelected}
          isCheatDetected={room.isCheatDetected}
          endedByDisconnect={
            room.host.isDisconnected || room.guest.isDisconnected
          }
        />
      );
    } else {
      return <></>;
    }
  };

  async function handleResign() {
    if (
      resignsubmissionLocked.current ||
      matchId === null ||
      room === null ||
      (room.currentPhase !== BattlePhases.SELECTING.name &&
        room.currentPhase !== BattlePhases.SHOWDOWN.name)
    ) {
      return;
    }

    resignsubmissionLocked.current = true;
    setResignsubmissionStatus(ApiProcessingStatus.PROCESSING);

    try {
      const { data } = await resign({
        matchId: matchId,
        isHost: isHost,
        expectedNextPhaseAt: room.nextPhaseAt,
        expectedSubmissionDeadline: room.submissionDeadline,
      });

      if (data.isSuccess) {
        return;
      }

      console.warn(data.detail);
    } catch (error) {
      console.error(error);
    }

    // サーバーからの拒否または通信失敗。手動で再試行できるようにする。
    resignsubmissionLocked.current = false;
    setResignsubmissionStatus(ApiProcessingStatus.IDLE);
  }

  return (
    <InBattleScreenLayout
      left={
        <LeftSidebar
          turnNo={room?.latestFixedTurn.turnNo}
          needToBeBackArrowDisplayed={false}
          needToBeResignDisplayed={canResign(room)}
          onClickResign={() => setIsResignDialogOpen(true)}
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
      <ConfirmationDialog
        open={isResignDialogOpen && canResign(room)}
        onConfirm={handleResign}
        onCancel={() => setIsResignDialogOpen(false)}
        disabledButtons={resignsubmissionStatus !== ApiProcessingStatus.IDLE}
      >
        勝負を諦めて降参しますか？
      </ConfirmationDialog>
    </InBattleScreenLayout>
  );
}

export default InBattleScreen;
