import { getDatabase } from 'firebase-admin/database';
import { onCall } from 'firebase-functions/https';
import { getInvalidArgumentError, getUnauthenticatedError } from '../../hidden';
import {
  region,
  databasePaths,
  BattleActionChoiceValidator,
  BattlePhases,
  BattleActions,
  databaseColumns,
  GameWinner,
  calculateSubmissionDeadline,
  SUBMISSION_DEADLINE_BUFFER_MS,
} from '../../shared';
import type {
  BattleRooms,
  BattleRoomsPublic,
  DeclareRematchWillRequest,
  DeclareRematchWillResponse,
  ReconnectIfPossibleRequest,
  ReconnectIfPossibleResponse,
  ResignRequest,
  ResignResponse,
  SubmitSelectedActionRequest,
  SubmitSelectedActionResponse,
} from '../../shared';
import { logger } from 'firebase-functions';
import { createInitialBattleRoom } from './tasks';

function rootOfRoomRef(matchId: string) {
  return getDatabase().ref(databasePaths.battleRooms.rootOfRoom(matchId));
}

// function rootOfPrivateRef(matchId: string) {
//   return getDatabase().ref(databasePaths.battleRooms.rootOfPrivate(matchId));
// }

function rootOfPublicRef(matchId: string) {
  return getDatabase().ref(databasePaths.battleRooms.rootOfPublic(matchId));
}

export const submitSelectedAction = onCall<SubmitSelectedActionRequest>(
  { region },
  async (request): Promise<SubmitSelectedActionResponse> => {
    const uid = request.auth?.uid;

    logger.info(`${uid}が行動提出を呼び出しました`);

    if (!uid) {
      throw getUnauthenticatedError();
    }

    const { matchId, isHost, turnNo, expectedSubmissionDeadline } =
      request.data;
    if (typeof matchId !== 'string' || !matchId || matchId.includes('/')) {
      return { isSuccess: false, detail: 'matchIdが不正な値です' };
    }
    const action = BattleActionChoiceValidator.fromName(
      request.data.action?.name,
    );

    const updatedGameWinnerWhenCheat = isHost
      ? GameWinner.GUEST
      : GameWinner.HOST;
    let hasAlreadySubmitted: boolean = false;
    let isUsingCheat: boolean = false;
    let checkedAt: number = 0;
    const result = await rootOfRoomRef(matchId).transaction(
      (current: BattleRooms | null) => {
        hasAlreadySubmitted = false;
        isUsingCheat = false;
        if (current === null) {
          return current;
        }

        const txPublic = current.public;
        const host = txPublic.host;
        const guest = txPublic.guest;
        if (
          (uid !== host.uid && uid !== guest.uid) ||
          isHost !== (uid === host.uid)
        ) {
          return current;
        }

        const latestFixedTurn = txPublic.latestFixedTurn;
        checkedAt = Date.now();
        if (
          turnNo !== latestFixedTurn.turnNo + 1 ||
          turnNo !== current.private.pendingTurn.turnNo ||
          txPublic.submissionDeadline !== expectedSubmissionDeadline ||
          txPublic.currentPhase !== BattlePhases.SELECTING.name ||
          txPublic.submissionDeadline <= checkedAt
        ) {
          // 過去ターン由来・別フェーズ中・期限切れの提出を受け付けない
          return current;
        }

        const storedMana = isHost
          ? latestFixedTurn.hostMana
          : latestFixedTurn.guestMana;
        if (
          !action ||
          !BattleActionChoiceValidator.isValid(action, storedMana)
        ) {
          // 画面で用意されていない或いはマナが不足する選択はチートとして処理
          isUsingCheat = true;
          return {
            ...current,
            [databaseColumns.battleRooms.public]: {
              ...txPublic,
              [databaseColumns.battleRooms.isCheatDetected]: true,
              [databaseColumns.battleRooms.gameWinner]:
                updatedGameWinnerWhenCheat,
              [databaseColumns.battleRooms.currentPhase]:
                BattlePhases.FINISHED.name,
              [databaseColumns.battleRooms.submissionDeadline]:
                calculateSubmissionDeadline(
                  Date.now(),
                  BattlePhases.FINISHED,
                  true,
                ),
            },
          };
        }

        const txPrivate = current.private;
        if (isHost) {
          if (txPrivate.pendingTurn.hostAction !== BattleActions.NOT_YET.name) {
            // 提出済みの状態ならば上書きを許さない
            hasAlreadySubmitted = true;
            return current;
          }
          txPrivate.pendingTurn.hostAction = action.name;
          txPublic.host.alreadySubmitted = true;
        } else {
          if (
            txPrivate.pendingTurn.guestAction !== BattleActions.NOT_YET.name
          ) {
            // 提出済みの状態ならば上書きを許さない
            hasAlreadySubmitted = true;
            return current;
          }
          txPrivate.pendingTurn.guestAction = action.name;
          txPublic.guest.alreadySubmitted = true;
        }

        const updatedRoom: BattleRooms = {
          private: txPrivate,
          public: txPublic,
        };
        return updatedRoom;
      },
    );

    const finalRoom = result.snapshot.val() as BattleRooms | null;
    if (finalRoom === null) {
      return { isSuccess: false, detail: 'matchIdが不正な値です' };
    }

    const finalPublic = finalRoom.public;
    const finalHost = finalPublic.host;
    const finalGuest = finalPublic.guest;
    if (
      (uid !== finalHost.uid && uid !== finalGuest.uid) ||
      isHost !== (uid === finalHost.uid)
    ) {
      throw getUnauthenticatedError();
    }

    if (isUsingCheat) {
      return { isSuccess: false, detail: '改竄を検知しました' };
    }

    const finalLatestFixedTurn = finalPublic.latestFixedTurn;
    if (
      turnNo !== finalLatestFixedTurn.turnNo + 1 ||
      finalPublic.currentPhase !== BattlePhases.SELECTING.name ||
      finalPublic.submissionDeadline !== expectedSubmissionDeadline ||
      finalPublic.submissionDeadline <= checkedAt
    ) {
      return { isSuccess: false, detail: '既に機を逸している提出です' };
    }

    const finalPrivate = finalRoom.private;
    if (
      (isHost && action?.name !== finalPrivate.pendingTurn.hostAction) ||
      (!isHost && action?.name !== finalPrivate.pendingTurn.guestAction) ||
      hasAlreadySubmitted
    ) {
      return { isSuccess: true, detail: '既に行動を選択済みです' };
    }

    return { isSuccess: true, detail: '' };
  },
);

export const declareRematchWill = onCall<DeclareRematchWillRequest>(
  { region },
  async (request): Promise<DeclareRematchWillResponse> => {
    const uid = request.auth?.uid;

    logger.info(`${uid}が再戦希望処理を呼び出しました`);

    if (!uid) {
      throw getUnauthenticatedError();
    }

    const { matchId, isHost, isRematchHoped, expectedSubmissionDeadline } =
      request.data;
    if (typeof isRematchHoped !== 'boolean') {
      throw getInvalidArgumentError('isRematchHoped');
    }
    if (typeof matchId !== 'string' || !matchId || matchId.includes('/')) {
      return { isSuccess: false, detail: 'matchIdが不正な値です' };
    }

    const rematchKey = isHost
      ? databaseColumns.battleRooms.host
      : databaseColumns.battleRooms.guest;

    let checkedAt: number = 0;
    let storedSubmissionDeadline: number = 0;
    const result = await rootOfRoomRef(matchId).transaction(
      (current: BattleRooms | null) => {
        if (current === null) {
          return current;
        }

        const txPublic = current.public;
        const host = txPublic.host;
        const guest = txPublic.guest;
        if (
          (uid !== host.uid && uid !== guest.uid) ||
          isHost !== (uid === host.uid)
        ) {
          return current;
        }

        if (
          txPublic.isCheatDetected ||
          host.isDisconnected ||
          guest.isDisconnected
        ) {
          // チート検出・切断により試合が終わった後にリクエストされた場合は受け付けない
          return current;
        }

        checkedAt = Date.now();
        storedSubmissionDeadline = txPublic.submissionDeadline;
        if (
          txPublic.currentPhase !== BattlePhases.FINISHED.name ||
          txPublic.submissionDeadline !== expectedSubmissionDeadline ||
          txPublic.submissionDeadline <= checkedAt
        ) {
          // 別フェーズ中・期限切れの提出を受け付けない
          return current;
        }

        if (typeof txPublic?.hopeRematch?.[rematchKey] === 'boolean') {
          // 既に提出済みならば上書き禁止
          return current;
        }

        const updatedHopeRematch = txPublic?.hopeRematch ?? {
          [rematchKey]: false,
        };
        updatedHopeRematch[rematchKey] = isRematchHoped;

        const bothHopeRematch =
          updatedHopeRematch[databaseColumns.battleRooms.host] === true &&
          updatedHopeRematch[databaseColumns.battleRooms.guest] === true;
        const mustDisperse =
          updatedHopeRematch[databaseColumns.battleRooms.host] === false ||
          updatedHopeRematch[databaseColumns.battleRooms.guest] === false;

        if (mustDisperse) {
          // 二人とも再戦希望という結果にならないことが確定しているため解散まで実施
          return {
            ...current,
            public: {
              ...txPublic,
              hopeRematch: updatedHopeRematch,
              currentPhase: BattlePhases.DISPERSED.name,
              submissionDeadline: -1,
            },
          };
        } else if (bothHopeRematch) {
          // 二人とも再戦希望しているので再戦開始
          return createInitialBattleRoom(host, guest, checkedAt);
        } else {
          // もう一人の再戦希望意志がまだ来ていないのでフェーズを変えない
          return {
            ...current,
            public: {
              ...txPublic,
              hopeRematch: updatedHopeRematch,
            },
          };
        }
      },
    );

    const finalRoom = result.snapshot.val() as BattleRooms | null;
    if (finalRoom === null) {
      return { isSuccess: false, detail: 'matchIdが不正な値です' };
    }

    const finalPublic = finalRoom.public;
    const finalHost = finalPublic.host;
    const finalGuest = finalPublic.guest;
    if (
      (uid !== finalHost.uid && uid !== finalGuest.uid) ||
      isHost !== (uid === finalHost.uid)
    ) {
      throw getUnauthenticatedError();
    }
    if (
      finalPublic.isCheatDetected ||
      finalHost.isDisconnected ||
      finalGuest.isDisconnected
    ) {
      return { isSuccess: true, detail: '解散となりました' };
    }

    const finalPhase = finalPublic.currentPhase;
    const finalHopeRematch = finalPublic?.hopeRematch;
    if (
      (finalPhase !== BattlePhases.FINISHED.name &&
        finalPhase !== BattlePhases.INTRO.name &&
        finalPhase !== BattlePhases.DISPERSED.name) ||
      storedSubmissionDeadline !== expectedSubmissionDeadline ||
      storedSubmissionDeadline <= checkedAt
    ) {
      return { isSuccess: false, detail: '既に機を逸している提出です' };
    }

    if (finalPhase === BattlePhases.FINISHED.name) {
      if (finalHopeRematch?.[rematchKey] !== isRematchHoped) {
        return { isSuccess: false, detail: '改竄を検知しました' };
      }
    } else if (finalPhase === BattlePhases.INTRO.name) {
      return { isSuccess: true, detail: '再戦が成立しました' };
    } else {
      return { isSuccess: true, detail: '解散となりました' };
    }

    return { isSuccess: true, detail: '' };
  },
);

export const resign = onCall<ResignRequest>(
  { region },
  async (request): Promise<ResignResponse> => {
    const uid = request.auth?.uid;

    logger.info(`${uid}が降参処理を呼び出しました`);

    if (!uid) {
      throw getUnauthenticatedError();
    }

    const { matchId, isHost, expectedNextPhaseAt, expectedSubmissionDeadline } =
      request.data;
    if (typeof matchId !== 'string' || !matchId || matchId.includes('/')) {
      return { isSuccess: false, detail: 'matchIdが不正な値です' };
    }

    let checkedAt: number = 0;
    let storedCurrentPhase: string = '';
    let storedNextPhaseAt: number = 0;
    let storedSubmissionDeadline: number = 0;
    const updatedGameWinner = isHost ? GameWinner.GUEST : GameWinner.HOST;
    const result = await rootOfPublicRef(matchId).transaction(
      (current: BattleRoomsPublic | null) => {
        if (current === null) {
          return current;
        }

        const host = current.host;
        const guest = current.guest;
        if (
          (uid !== host.uid && uid !== guest.uid) ||
          isHost !== (uid === host.uid)
        ) {
          return current;
        }

        checkedAt = Date.now();
        storedCurrentPhase = current.currentPhase;
        storedNextPhaseAt = current.nextPhaseAt;
        storedSubmissionDeadline = current.submissionDeadline;
        // 別フェーズ中・期限切れの提出を受け付けない
        if (
          (current.currentPhase !== BattlePhases.SELECTING.name &&
            current.currentPhase !== BattlePhases.SHOWDOWN.name) ||
          current.nextPhaseAt !== expectedNextPhaseAt ||
          current.submissionDeadline !== expectedSubmissionDeadline
        ) {
          return current;
        }
        if (
          (current.currentPhase === BattlePhases.SELECTING.name &&
            current.submissionDeadline <= checkedAt) ||
          (current.currentPhase === BattlePhases.SHOWDOWN.name &&
            current.nextPhaseAt <= checkedAt)
        ) {
          return current;
        }

        if (current.gameWinner !== GameWinner.NOT_YET) {
          // 既に相手が降参済みならば上書き禁止
          return current;
        }

        return {
          ...current,
          [databaseColumns.battleRooms.gameWinner]: updatedGameWinner,
          [databaseColumns.battleRooms.currentPhase]:
            BattlePhases.FINISHED.name,
          [databaseColumns.battleRooms.isResignSelected]: true,
          [databaseColumns.battleRooms.submissionDeadline]:
            calculateSubmissionDeadline(Date.now(), BattlePhases.FINISHED),
        };
      },
    );

    const finalPublic = result.snapshot.val() as BattleRoomsPublic | null;
    if (finalPublic === null) {
      return { isSuccess: false, detail: 'matchIdが不正な値です' };
    }

    const finalHost = finalPublic.host;
    const finalGuest = finalPublic.guest;
    if (
      (uid !== finalHost.uid && uid !== finalGuest.uid) ||
      isHost !== (uid === finalHost.uid)
    ) {
      throw getUnauthenticatedError();
    }

    const finalPhase = finalPublic.currentPhase;
    if (
      storedNextPhaseAt !== expectedNextPhaseAt ||
      storedSubmissionDeadline !== expectedSubmissionDeadline ||
      finalPhase !== BattlePhases.FINISHED.name
    ) {
      return { isSuccess: false, detail: '既に機を逸している提出です' };
    }
    if (
      (storedCurrentPhase === BattlePhases.SELECTING.name &&
        storedSubmissionDeadline <= checkedAt) ||
      (storedCurrentPhase === BattlePhases.SHOWDOWN.name &&
        storedNextPhaseAt <= checkedAt)
    ) {
      return { isSuccess: false, detail: '既に機を逸している提出です' };
    }

    if (updatedGameWinner !== finalPublic.gameWinner) {
      return { isSuccess: true, detail: '既に相手が降参済みです' };
    }
    return { isSuccess: true, detail: '' };
  },
);

const ReconnectDecision = {
  REJOIN: 'rejoin',
  WITH_CONSUMPTION_OF_RIGHT: 'withConsumptionOfRight',
  EXPIRED: 'expired',
  ALREADY_LOST_RIGHT: 'alreadyLostRight',
  NOT_GRACE_YET: 'notGraceYet',
};
type ReconnectDecision =
  (typeof ReconnectDecision)[keyof typeof ReconnectDecision];

function decideReconnect(
  room: BattleRooms,
  myRole:
    | typeof databaseColumns.battleRooms.host
    | typeof databaseColumns.battleRooms.guest,
  now: number,
): ReconnectDecision {
  const state = room.public;
  const player = state[myRole];

  if (state.currentPhase === BattlePhases.RECONNECT_GRACE.name) {
    if (now >= state.nextPhaseAt) {
      return ReconnectDecision.EXPIRED;
    }
    if (!player.isDisconnected) {
      return ReconnectDecision.REJOIN;
    }
    return player.canReconnect
      ? ReconnectDecision.WITH_CONSUMPTION_OF_RIGHT
      : ReconnectDecision.ALREADY_LOST_RIGHT;
  }

  if (
    state.currentPhase !== BattlePhases.SELECTING.name ||
    now < state.submissionDeadline - SUBMISSION_DEADLINE_BUFFER_MS
  ) {
    return ReconnectDecision.REJOIN;
  }

  // 提出期限を迎えたが再接続猶予フェーズへの遷移が未済である場合
  const turn = room.private.pendingTurn;
  const hostMissing = turn.hostAction === BattleActions.NOT_YET.name;
  const guestMissing = turn.guestAction === BattleActions.NOT_YET.name;

  if (!hostMissing && !guestMissing) {
    return ReconnectDecision.REJOIN;
  }
  if (hostMissing && guestMissing) {
    return ReconnectDecision.EXPIRED;
  }

  const submissionMissingRole = hostMissing
    ? databaseColumns.battleRooms.host
    : databaseColumns.battleRooms.guest;
  const graceEndsAt =
    state.submissionDeadline + BattlePhases.RECONNECT_GRACE.durationMilliSec;

  if (now >= graceEndsAt) {
    return ReconnectDecision.EXPIRED;
  }
  if (myRole !== submissionMissingRole) {
    return ReconnectDecision.REJOIN;
  }
  return player.canReconnect
    ? ReconnectDecision.NOT_GRACE_YET
    : ReconnectDecision.ALREADY_LOST_RIGHT;
}

export const reconnectIfPossible = onCall<ReconnectIfPossibleRequest>(
  { region },
  async (request): Promise<ReconnectIfPossibleResponse> => {
    const uid = request.auth?.uid;

    logger.info(`${uid}が再接続処理を呼び出しました`);

    if (!uid) {
      throw getUnauthenticatedError();
    }

    const { matchId, isHost, expectedGameStartedAt } = request.data;
    if (typeof matchId !== 'string' || !matchId || matchId.includes('/')) {
      return { isSuccess: false, detail: 'matchIdが不正な値です' };
    }

    const entryRef = await getDatabase().ref(
      databasePaths.randomMatchWaitingEntries.rootOfEachUser(uid),
    );
    const entrySnapshot = await entryRef.get();
    if (
      !entrySnapshot.exists() ||
      entrySnapshot
        .child(databaseColumns.randomMatchWaitingEntries.matchId)
        .val() !== matchId
    ) {
      return { isSuccess: false, detail: '既に存在しない部屋' };
    }

    const myRole = isHost
      ? databaseColumns.battleRooms.host
      : databaseColumns.battleRooms.guest;
    let decision: ReconnectDecision = ReconnectDecision.EXPIRED;

    const result = await rootOfRoomRef(matchId).transaction(
      (room: BattleRooms | null): BattleRooms | null => {
        decision = ReconnectDecision.EXPIRED;
        if (room === null) {
          return room;
        }

        const txPublic = room.public;
        if (txPublic[myRole].uid !== uid) {
          return room;
        }
        if (
          txPublic.gameStartedAt !== expectedGameStartedAt ||
          txPublic.currentPhase === BattlePhases.FINISHED.name ||
          txPublic.currentPhase === BattlePhases.DISPERSED.name
        ) {
          return room;
        }

        const now = Date.now();
        decision = decideReconnect(room, myRole, now);
        if (decision !== ReconnectDecision.WITH_CONSUMPTION_OF_RIGHT) {
          return room;
        }

        const deadline = calculateSubmissionDeadline(
          now,
          BattlePhases.SELECTING,
        );
        return {
          ...room,
          public: {
            ...txPublic,
            [myRole]: {
              ...txPublic[myRole],
              canReconnect: false,
              isDisconnected: false,
            },
            currentPhase: BattlePhases.SELECTING.name,
            submissionDeadline: deadline,
            nextPhaseAt: deadline,
          },
        };
      },
    );

    const finalRoom = result.snapshot.val() as BattleRooms | null;
    if (finalRoom === null) {
      return { isSuccess: false, detail: '既に存在しない部屋' };
    }
    if (finalRoom.public[myRole].uid !== uid) {
      throw getUnauthenticatedError();
    }

    const replies = {
      [ReconnectDecision.REJOIN]: {
        isSuccess: true,
        detail: '消費せず再接続成功',
      },
      [ReconnectDecision.WITH_CONSUMPTION_OF_RIGHT]: {
        isSuccess: true,
        detail: '消費したうえで再接続成功なので次からは不可能',
      },
      [ReconnectDecision.EXPIRED]: {
        isSuccess: false,
        detail: '既に再接続可能期間終了済み',
      },
      [ReconnectDecision.ALREADY_LOST_RIGHT]: {
        isSuccess: false,
        detail: '既に再接続権消費済み',
      },
      [ReconnectDecision.NOT_GRACE_YET]: {
        isSuccess: false,
        detail: '再接続猶予フェーズへの遷移が未済',
      },
    } satisfies Record<ReconnectDecision, ReconnectIfPossibleResponse>;

    return replies[decision];
  },
);
