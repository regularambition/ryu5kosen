import { getDatabase } from 'firebase-admin/database';
import {
  BattleActions,
  BattlePhases,
  BattleRoomsPublic,
  GameWinner,
  calculateSubmissionDeadline,
  databaseColumns,
  databasePaths,
  region,
  type BattlePlayer,
  type BattleRooms,
} from '../../shared';
import { onTaskDispatched } from 'firebase-functions/tasks';
import { getFunctions } from 'firebase-admin/functions';
import { onValueWritten } from 'firebase-functions/database';
import { generateTaskName } from '../../hidden';

export function createInitialBattleRoom(
  host: BattlePlayer,
  guest: BattlePlayer,
  now: number,
): BattleRooms {
  const col = databaseColumns.battleRooms;
  return {
    [col.private]: {
      [col.pendingTurn]: {
        [col.turnNo]: 1,
        [col.hostAction]: BattleActions.NOT_YET.name,
        [col.guestAction]: BattleActions.NOT_YET.name,
      },
    },
    [col.public]: {
      [col.host]: host,
      [col.guest]: guest,
      [col.currentPhase]: BattlePhases.INTRO.name,
      [col.nextPhaseAt]: now + BattlePhases.INTRO.durationMilliSec,
      [col.latestFixedTurn]: {
        [col.turnNo]: 0,
        [col.hostAction]: BattleActions.CHARGE.name,
        [col.guestAction]: BattleActions.CHARGE.name,
        [col.hostMana]: 1,
        [col.guestMana]: 1,
        [col.hostScore]: 0,
        [col.guestScore]: 0,
      },
      [col.submissionDeadline]: -1,
      [col.gameWinner]: GameWinner.NOT_YET,
    },
  };
}

type PhaseShiftTask = {
  matchId: string;
  nextPhaseAt: number;
};

const phaseShiftQueue = generateTaskName('shiftPhase');

export const schedulePhaseShift = onValueWritten(
  {
    ref: databasePaths.battleRooms.rootOfPublic('{matchId}'),
    region,
    retry: true,
  },
  async (event) => {
    const before = event.data.before.val() as BattleRoomsPublic | null;
    const after = event.data.after.val() as BattleRoomsPublic | null;

    if (after?.currentPhase !== BattlePhases.INTRO.name) {
      return;
    }

    // intro の開始時、または intro の終了予定時刻が変わったときだけ予約する。
    if (
      before?.currentPhase === after.currentPhase &&
      before.nextPhaseAt === after.nextPhaseAt
    ) {
      return;
    }

    const queue = getFunctions().taskQueue<PhaseShiftTask>(phaseShiftQueue);
    await queue.enqueue(
      { matchId: event.params.matchId, nextPhaseAt: after.nextPhaseAt },
      { scheduleTime: new Date(after.nextPhaseAt) },
    );
  },
);

export const shiftPhase = onTaskDispatched<PhaseShiftTask>(
  {
    region,
    retryConfig: { maxAttempts: 5, minBackoffSeconds: 1 },
  },
  async ({ data: { matchId, nextPhaseAt } }) => {
    if (Date.now() < nextPhaseAt) {
      throw new Error('フェーズの切り替え時刻に達していません。');
    }

    const publicRef = getDatabase().ref(
      databasePaths.battleRooms.rootOfPublic(matchId),
    );

    await publicRef.transaction(
      (room: BattleRoomsPublic | null): BattleRoomsPublic | null => {
        // 予約を作った時点の intro が、今も同じ期限で続いているか確認する。
        if (
          room?.currentPhase !== BattlePhases.INTRO.name ||
          room.nextPhaseAt !== nextPhaseAt
        ) {
          return room;
        }

        const deadline = calculateSubmissionDeadline(Date.now());
        return {
          ...room,
          currentPhase: BattlePhases.SELECTING.name,
          submissionDeadline: deadline,
          nextPhaseAt: deadline,
        };
      },
    );
  },
);
