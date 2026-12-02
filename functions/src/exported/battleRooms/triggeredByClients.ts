import { getDatabase } from 'firebase-admin/database';
import { onCall } from 'firebase-functions/https';
import { getUnauthenticatedError } from '../../hidden';
import {
  region,
  databasePaths,
  BattleActionChoiceValidator,
  BattlePhases,
  BattleActions,
  databaseColumns,
} from '../../shared';
import type {
  BattleRooms,
  DeclareRematchWillRequest,
  DeclareRematchWillResponse,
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

// function rootOfPublicRef(matchId: string) {
//   return getDatabase().ref(databasePaths.battleRooms.rootOfPublic(matchId));
// }

export const submitSelectedAction = onCall<SubmitSelectedActionRequest>(
  { region },
  async (request): Promise<SubmitSelectedActionResponse> => {
    const uid = request.auth?.uid;

    logger.info(`${uid}が行動提出を呼び出しました`);

    if (!uid) {
      throw getUnauthenticatedError();
    }

    const { matchId, isHost, turnNo } = request.data;
    if (typeof matchId !== 'string' || !matchId || matchId.includes('/')) {
      return { isSuccess: false, detail: 'matchIdが不正な値です' };
    }
    const action = BattleActionChoiceValidator.fromName(
      request.data.action?.name,
    );
    if (!action) {
      return { isSuccess: false, detail: '改竄を検知しました' };
    }

    let checkedAt: number = 0;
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

        const latestFixedTurn = txPublic.latestFixedTurn;
        checkedAt = Date.now();
        if (
          turnNo !== latestFixedTurn.turnNo + 1 ||
          turnNo !== current.private.pendingTurn.turnNo ||
          txPublic.currentPhase !== BattlePhases.SELECTING.name ||
          txPublic.submissionDeadline <= checkedAt
        ) {
          // 過去ターン由来・別フェーズ中・期限切れの提出を受け付けない
          return current;
        }

        const storedMana = isHost
          ? latestFixedTurn.hostMana
          : latestFixedTurn.guestMana;
        if (!BattleActionChoiceValidator.isValid(action, storedMana)) {
          // マナが不足する選択は画面で許されていないはずなので改竄扱いとする
          return current;
        }

        const txPrivate = current.private;
        if (isHost) {
          if (txPrivate.pendingTurn.hostAction !== BattleActions.NOT_YET.name) {
            // 提出済みの状態ならば上書きを許さない
            return current;
          }
          txPrivate.pendingTurn.hostAction = action.name;
        } else {
          if (
            txPrivate.pendingTurn.guestAction !== BattleActions.NOT_YET.name
          ) {
            // 提出済みの状態ならば上書きを許さない
            return current;
          }
          txPrivate.pendingTurn.guestAction = action.name;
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
    if (uid !== finalHost.uid && uid !== finalGuest.uid) {
      throw getUnauthenticatedError();
    }
    if (isHost !== (uid === finalHost.uid)) {
      return { isSuccess: false, detail: '改竄を検知しました' };
    }

    const finalLatestFixedTurn = finalPublic.latestFixedTurn;
    if (
      turnNo !== finalLatestFixedTurn.turnNo + 1 ||
      finalPublic.currentPhase !== BattlePhases.SELECTING.name ||
      finalPublic.submissionDeadline <= checkedAt
    ) {
      return { isSuccess: false, detail: '既に機を逸している提出です' };
    }

    const finalStoredMana = isHost
      ? finalLatestFixedTurn.hostMana
      : finalLatestFixedTurn.guestMana;
    if (!BattleActionChoiceValidator.isValid(action, finalStoredMana)) {
      return { isSuccess: false, detail: '改竄を検知しました' };
    }

    const finalPrivate = finalRoom.private;
    if (
      (isHost && action.name !== finalPrivate.pendingTurn.hostAction) ||
      (!isHost && action.name !== finalPrivate.pendingTurn.guestAction)
    ) {
      return { isSuccess: false, detail: '改竄を検知しました' };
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

    const { matchId, isHost, isRematchHoped } = request.data;
    if (typeof matchId !== 'string' || !matchId || matchId.includes('/')) {
      return { isSuccess: false, detail: 'matchIdが不正な値です' };
    }

    const rematchKey = isHost
      ? databaseColumns.battleRooms.host
      : databaseColumns.battleRooms.guest;

    let checkedAt: number = 0;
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

        checkedAt = Date.now();
        if (
          txPublic.currentPhase !== BattlePhases.FINISHED.name ||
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

        if (!isRematchHoped) {
          // 二人とも再戦希望という結果にならないことが確定しているため解散まで実施
          return {
            ...current,
            public: {
              ...txPublic,
              hopeRematch: updatedHopeRematch,
              currentPhase: BattlePhases.DISPERSED.name,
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
    if (uid !== finalHost.uid && uid !== finalGuest.uid) {
      throw getUnauthenticatedError();
    }
    if (isHost !== (uid === finalHost.uid)) {
      return { isSuccess: false, detail: '改竄を検知しました' };
    }

    const finalPhase = finalPublic.currentPhase;
    const finalHopeRematch = finalPublic?.hopeRematch;
    if (isRematchHoped) {
      if (finalPhase === BattlePhases.FINISHED.name) {
        if (finalHopeRematch?.[rematchKey] !== isRematchHoped) {
          return { isSuccess: false, detail: '改竄を検知しました' };
        }
      } else if (finalPhase !== BattlePhases.INTRO.name) {
        return { isSuccess: false, detail: '既に機を逸している提出です' };
      }
    } else if (finalHopeRematch?.[rematchKey] !== isRematchHoped) {
      return { isSuccess: false, detail: '改竄を検知しました' };
    }

    return { isSuccess: true, detail: '' };
  },
);
