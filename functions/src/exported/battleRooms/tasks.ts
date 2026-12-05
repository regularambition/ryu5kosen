import { getDatabase } from 'firebase-admin/database';
import {
  BattleActionChoiceValidator,
  BattleActions,
  BattlePhases,
  BattleRoomsPublic,
  GameWinner,
  MAX_TURN,
  RandomMatchWaitingEntryStatus,
  TARGET_SCORE,
  TurnWinner,
  calculateSubmissionDeadline,
  databaseColumns,
  databasePaths,
  region,
  type BattlePlayer,
  type BattleRooms,
  type RandomMatchWaitingEntry,
} from '../../shared';
import { onTaskDispatched } from 'firebase-functions/tasks';
import { getFunctions } from 'firebase-admin/functions';
import { onValueWritten } from 'firebase-functions/database';
import { generateTaskName } from '../../hidden';

const INITIAL_MANA = 1;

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
        [col.hostMana]: INITIAL_MANA,
        [col.guestMana]: INITIAL_MANA,
        [col.hostScore]: 0,
        [col.guestScore]: 0,
        [col.turnWinner]: TurnWinner.DRAW,
      },
      [col.submissionDeadline]: -1,
      [col.gameWinner]: GameWinner.NOT_YET,
      [col.isResignSelected]: false,
      [col.isCheatDetected]: false,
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

        const deadline = calculateSubmissionDeadline(
          Date.now(),
          BattlePhases.SELECTING,
        );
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

type PlayableAction = Exclude<BattleActions, typeof BattleActions.NOT_YET>;

function scoreGain(action: PlayableAction, opponent: PlayableAction): number {
  if (
    (action === BattleActions.ATTACK && opponent === BattleActions.CHARGE) ||
    (action === BattleActions.BEAM &&
      (opponent === BattleActions.ATTACK ||
        opponent === BattleActions.CHARGE ||
        opponent === BattleActions.DEFENSE))
  ) {
    return action.scoreGain;
  }
  return 0;
}

export const finalizeSubmittedTurn = onValueWritten(
  {
    ref: `/${databaseColumns.battleRooms.nameOfTable}/{matchId}/${databaseColumns.battleRooms.private}/${databaseColumns.battleRooms.pendingTurn}`,
    region,
    retry: true,
  },
  async (event) => {
    const submitted = event.data.after.val() as
      BattleRooms['private']['pendingTurn'] | null;
    if (
      !submitted ||
      submitted.hostAction === BattleActions.NOT_YET.name ||
      submitted.guestAction === BattleActions.NOT_YET.name
    ) {
      return;
    }

    const roomRef = getDatabase().ref(
      databasePaths.battleRooms.rootOfRoom(event.params.matchId),
    );
    await roomRef.transaction(
      (room: BattleRooms | null): BattleRooms | null => {
        if (!room || room.public.currentPhase !== BattlePhases.SELECTING.name) {
          return room;
        }
        const pending = room.private.pendingTurn;
        const last = room.public.latestFixedTurn;
        if (
          pending.turnNo !== submitted.turnNo ||
          pending.turnNo !== last.turnNo + 1
        ) {
          return room;
        }

        const host = BattleActionChoiceValidator.fromName(pending.hostAction);
        const guest = BattleActionChoiceValidator.fromName(pending.guestAction);
        if (
          !host ||
          !guest ||
          !BattleActionChoiceValidator.isValid(host, last.hostMana) ||
          !BattleActionChoiceValidator.isValid(guest, last.guestMana)
        ) {
          return room;
        }

        const hostPoints = scoreGain(host, guest);
        const guestPoints = scoreGain(guest, host);
        const turnWinner =
          hostPoints > 0
            ? TurnWinner.HOST
            : guestPoints > 0
              ? TurnWinner.GUEST
              : TurnWinner.DRAW;

        return {
          ...room,
          public: {
            ...room.public,
            latestFixedTurn: {
              turnNo: pending.turnNo,
              hostAction: host.name,
              guestAction: guest.name,
              hostMana:
                turnWinner !== TurnWinner.DRAW
                  ? INITIAL_MANA
                  : last.hostMana - host.manaConsumption,
              guestMana:
                turnWinner !== TurnWinner.DRAW
                  ? INITIAL_MANA
                  : last.guestMana - guest.manaConsumption,
              hostScore: last.hostScore + hostPoints,
              guestScore: last.guestScore + guestPoints,
              turnWinner: turnWinner,
            },
            currentPhase: BattlePhases.SHOWDOWN.name,
            nextPhaseAt: Date.now() + BattlePhases.SHOWDOWN.durationMilliSec,
            submissionDeadline: -1,
          },
          private: {
            ...room.private,
            pendingTurn: {
              turnNo: pending.turnNo + 1,
              hostAction: BattleActions.NOT_YET.name,
              guestAction: BattleActions.NOT_YET.name,
            },
          },
        };
      },
    );
  },
);

const showdownTerminationQueue = generateTaskName('terminateShowdown');

export const scheduleShowdownTermination = onValueWritten(
  {
    ref: databasePaths.battleRooms.rootOfPublic('{matchId}'),
    region,
    retry: true,
  },
  async (event) => {
    const before = event.data.before.val() as BattleRoomsPublic | null;
    const after = event.data.after.val() as BattleRoomsPublic | null;

    if (after?.currentPhase !== BattlePhases.SHOWDOWN.name) {
      return;
    }

    if (before?.currentPhase !== BattlePhases.SELECTING.name) {
      return;
    }

    const queue = getFunctions().taskQueue<PhaseShiftTask>(
      showdownTerminationQueue,
    );
    await queue.enqueue(
      { matchId: event.params.matchId, nextPhaseAt: after.nextPhaseAt },
      { scheduleTime: new Date(after.nextPhaseAt) },
    );
  },
);

export const terminateShowdown = onTaskDispatched<PhaseShiftTask>(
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
        if (
          room?.currentPhase !== BattlePhases.SHOWDOWN.name ||
          room.nextPhaseAt !== nextPhaseAt
        ) {
          return room;
        }

        const latestFixedTurn = room.latestFixedTurn;
        if (
          Math.max(latestFixedTurn.hostScore, latestFixedTurn.guestScore) ===
            TARGET_SCORE ||
          latestFixedTurn.turnNo === MAX_TURN
        ) {
          return {
            ...room,
            currentPhase: BattlePhases.FINISHED.name,
            submissionDeadline: calculateSubmissionDeadline(
              Date.now(),
              BattlePhases.FINISHED,
            ),
            gameWinner:
              latestFixedTurn.hostScore > latestFixedTurn.guestScore
                ? GameWinner.HOST
                : latestFixedTurn.hostScore < latestFixedTurn.guestScore
                  ? GameWinner.GUEST
                  : GameWinner.DRAW,
          };
        } else {
          const deadline = calculateSubmissionDeadline(
            Date.now(),
            BattlePhases.SELECTING,
          );
          return {
            ...room,
            currentPhase: BattlePhases.SELECTING.name,
            submissionDeadline: deadline,
            nextPhaseAt: deadline,
          };
        }
      },
    );
  },
);

const rematchReceptionTerminationQueue = generateTaskName(
  'terminateRematchReception',
);

export const scheduleRematchReceptionTermination = onValueWritten(
  {
    ref: databasePaths.battleRooms.rootOfPublic('{matchId}'),
    region,
    retry: true,
  },
  async (event) => {
    const before = event.data.before.val() as BattleRoomsPublic | null;
    const after = event.data.after.val() as BattleRoomsPublic | null;

    if (after?.currentPhase !== BattlePhases.FINISHED.name) {
      return;
    }

    if (
      before?.currentPhase !== BattlePhases.SHOWDOWN.name &&
      before?.currentPhase !== BattlePhases.SELECTING.name
    ) {
      return;
    }

    if (after.submissionDeadline === -1) {
      return;
    }

    const queue = getFunctions().taskQueue<PhaseShiftTask>(
      rematchReceptionTerminationQueue,
    );
    await queue.enqueue(
      { matchId: event.params.matchId, nextPhaseAt: after.submissionDeadline },
      { scheduleTime: new Date(after.submissionDeadline) },
    );
  },
);

export const terminateRematchReception = onTaskDispatched<PhaseShiftTask>(
  {
    region,
    retryConfig: { maxAttempts: 5, minBackoffSeconds: 1 },
  },
  async ({ data: { matchId, nextPhaseAt } }) => {
    const submissionDeadline = nextPhaseAt;
    if (Date.now() < submissionDeadline) {
      throw new Error('再戦希望受付終了時刻に達していません。');
    }

    const publicRef = getDatabase().ref(
      databasePaths.battleRooms.rootOfPublic(matchId),
    );

    await publicRef.transaction(
      (room: BattleRoomsPublic | null): BattleRoomsPublic | null => {
        if (
          room?.currentPhase !== BattlePhases.FINISHED.name ||
          room.submissionDeadline !== submissionDeadline
        ) {
          return room;
        }

        // 既に両者が再戦希望済みならば再戦希望受付の打ち切り操作をしない
        const bothHopeRematch =
          room.hopeRematch?.host === true && room.hopeRematch?.guest === true;
        if (bothHopeRematch) {
          return room;
        }

        return {
          ...room,
          currentPhase: BattlePhases.DISPERSED.name,
          submissionDeadline: -1,
        };
      },
    );
  },
);

export const clearWaitingEntryWhenDispersed = onValueWritten(
  {
    ref: databasePaths.battleRooms.rootOfPublic('{matchId}'),
    region,
    retry: true,
  },
  async (event) => {
    const before = event.data.before.val() as BattleRoomsPublic | null;
    const after = event.data.after.val() as BattleRoomsPublic | null;

    if (after?.currentPhase !== BattlePhases.DISPERSED.name) {
      return;
    }

    if (before?.currentPhase !== BattlePhases.FINISHED.name) {
      return;
    }

    const { matchId } = event.params;
    await Promise.all(
      [after.host.uid, after.guest.uid].map((uid) => {
        const entryRef = getDatabase().ref(
          databasePaths.randomMatchWaitingEntries.rootOfEachUser(uid),
        );
        return entryRef.transaction((entry: RandomMatchWaitingEntry | null) => {
          if (
            entry?.status === RandomMatchWaitingEntryStatus.MATCHED &&
            entry.matchId === matchId
          ) {
            return null;
          }
          return entry;
        });
      }),
    );
  },
);
