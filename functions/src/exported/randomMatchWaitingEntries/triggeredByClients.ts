import { getDatabase } from 'firebase-admin/database';
import { HttpsError, onCall } from 'firebase-functions/https';
import { getInvalidArgumentError, getUnauthenticatedError } from '../../hidden';
import {
  RandomMatchWaitingEntryStatus as Status,
  region,
  databasePaths,
} from '../../shared';
import type {
  CancelWaitingEntryRequest,
  JoinRandomMatchQueueRequest,
  RandomMatchWaitingEntry,
} from '../../shared';
import { logger } from 'firebase-functions';
import { SearchIdValidator } from '../../shared/validators/SearchIdValidator';

type Entry = RandomMatchWaitingEntry;
type Queue = Record<string, Entry>;

const SEARCH_DURATION_MS = 60_000;
// const SEARCH_DURATION_MS = 10_000;

function queueRef() {
  return getDatabase().ref(
    databasePaths.randomMatchWaitingEntries.rootOfTable(),
  );
}

function requireUid(uid: string | undefined): string {
  if (!uid) {
    throw getUnauthenticatedError();
  }
  return uid;
}

function requireSearchId(value: unknown): string {
  if (typeof value !== 'string' || !SearchIdValidator.isValid(value)) {
    throw getInvalidArgumentError('searchId');
  }
  return value;
}

export const joinRandomMatchQueue = onCall<JoinRandomMatchQueueRequest>(
  { region },
  async (request): Promise<Entry> => {
    const uid = requireUid(request.auth?.uid);
    const searchId = requireSearchId(request.data?.searchId);
    const previousSearchId =
      request.data.previousSearchId === null
        ? null
        : requireSearchId(request.data.previousSearchId);

    const result = await queueRef().transaction((current: Queue | null) => {
      const queue = current ?? {};
      const mine = queue[uid];
      const now = Date.now();

      // 同じ検索の再送。期限を延ばしたり、成立済みの結果を消したりしない。
      if (mine?.searchId === searchId) {
        return current;
      }

      // 別の画面がすでに次の検索を開始した。
      if ((mine?.searchId ?? null) !== previousSearchId) {
        return current;
      }

      // 現在進行中の検索、または成立済みの対戦を保護する。
      if (mine?.status === Status.MATCHED) {
        return current;
      }
      if (mine?.status === Status.WAITING && mine.expiresAt > now) {
        return current;
      }

      queue[uid] = {
        searchId,
        status: Status.WAITING,
        isHost: false,
        expiresAt: now + SEARCH_DURATION_MS,
      };

      return queue;
    });

    const mine = result.snapshot.child(uid).val() as Entry | null;
    if (mine?.searchId !== searchId) {
      throw new HttpsError(
        'failed-precondition',
        '現在の検索状態が変わりました。検索結果を再取得してください。',
      );
    }

    logger.info(`${uid}が対戦相手待機キューに追加されました`);

    return mine;
  },
);

export const cancelWaitingEntry = onCall<CancelWaitingEntryRequest>(
  { region },
  async (request): Promise<Entry | null> => {
    const uid = requireUid(request.auth?.uid);
    const searchId = requireSearchId(request.data?.searchId);

    const result = await queueRef()
      .child(uid)
      .transaction((mine: Entry | null) => {
        // 古いタイマーや戻る操作は、次の検索に影響させない。
        if (!mine || mine.searchId !== searchId) {
          return mine;
        }
        if (mine.status !== Status.WAITING) {
          return mine;
        }

        // 既にタイムアウト時刻を迎えている場合はタイムアウトが優先される
        if (mine.expiresAt <= Date.now()) {
          return { ...mine, status: Status.TIMED_OUT, isHost: false };
        }
        return { ...mine, status: Status.CANCELLED, isHost: false };
      });

    const mine = result.snapshot.val() as Entry | null;
    return mine?.searchId === searchId ? mine : null;
  },
);
