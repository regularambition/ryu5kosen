import { getDatabase } from 'firebase-admin/database';
import { getFunctions } from 'firebase-admin/functions';
import { onValueWritten } from 'firebase-functions/v2/database';
import { onTaskDispatched } from 'firebase-functions/v2/tasks';
import {
  databaseColumns,
  RandomMatchWaitingEntryStatus as Status,
  region,
  databasePaths,
} from '../../shared';
import type { RandomMatchWaitingEntry } from '../../shared';
import { logger } from 'firebase-functions';
import { randomUUID } from 'node:crypto';

type TimeoutTask = {
  uid: string;
  searchId: string;
  expiresAt: number;
};

const table = databaseColumns.randomMatchWaitingEntries.nameOfTable;
const taskName = `locations/${region}/functions/expireRandomMatchWaitingEntry`;

export const scheduleMatchMakingTimeout = onValueWritten(
  { ref: `/${table}/{uid}`, region, retry: true },
  async (event) => {
    const before = event.data.before.val() as RandomMatchWaitingEntry | null;
    const after = event.data.after.val() as RandomMatchWaitingEntry | null;

    if (after?.status !== Status.WAITING) {
      return;
    }

    // 同じ検索が同じ期限で待機し続けている場合、予約はすでにある。
    if (
      before?.status === Status.WAITING &&
      before.searchId === after.searchId &&
      before.expiresAt === after.expiresAt
    ) {
      return;
    }

    const queue = getFunctions().taskQueue<TimeoutTask>(taskName);

    await queue.enqueue(
      {
        uid: event.params.uid,
        searchId: after.searchId,
        expiresAt: after.expiresAt,
      },
      { scheduleTime: new Date(after.expiresAt) },
    );

    logger.info(
      `${event.params.uid}の対戦相手検索タイムアウトが予約されました（${after.expiresAt}）`,
    );
  },
);

export const expireRandomMatchWaitingEntry = onTaskDispatched<TimeoutTask>(
  {
    region,
    retryConfig: {
      maxAttempts: 5,
      minBackoffSeconds: 1,
    },
  },
  async ({ data }) => {
    const { uid, searchId, expiresAt } = data;
    const entryRef = getDatabase().ref(
      databasePaths.randomMatchWaitingEntries.rootOfEachUser(uid),
    );

    // 時計のずれなどで期限より早ければ、タスクを再試行させる。
    if (Date.now() < expiresAt) {
      throw new Error('検索期限に達していません。');
    }

    await entryRef.transaction((current: RandomMatchWaitingEntry | null) => {
      if (
        current === null ||
        current.searchId !== searchId ||
        current.expiresAt !== expiresAt ||
        current.status !== Status.WAITING
      ) {
        return current;
      }

      return { ...current, status: Status.TIMED_OUT };
    });

    logger.info(
      `${uid}の対戦相手検索がタイムアウトとなりました（${expiresAt}）`,
    );
  },
);

type WaitingQueue = Record<string, RandomMatchWaitingEntry>;

function tryMatch(
  queue: WaitingQueue,
  uid: string,
  now: number,
  matchId: string,
): void {
  const mine = queue[uid];

  const opponent = Object.entries(queue).find(
    ([otherUid, entry]) =>
      otherUid !== uid &&
      entry.status === Status.WAITING &&
      entry.expiresAt > now,
  );

  if (!opponent) {
    return;
  }

  const [otherUid, other] = opponent;
  queue[uid] = { ...mine, status: Status.MATCHED, matchId };
  queue[otherUid] = { ...other, status: Status.MATCHED, matchId };

  logger.info(`${uid}のマッチング成功（${matchId}）`);
}

export const matchWaitingPlayers = onValueWritten(
  { ref: `/${table}/{uid}`, region, retry: true },
  async (event) => {
    const before = event.data.before.val() as RandomMatchWaitingEntry | null;
    const after = event.data.after.val() as RandomMatchWaitingEntry | null;

    // 成立・キャンセル・タイムアウト・削除による書き込みは対象外。
    if (after?.status !== Status.WAITING) {
      return;
    }

    // 初回参加と、新しい searchId による再検索でだけ実行する。
    if (
      before?.status === Status.WAITING &&
      before.searchId === after.searchId
    ) {
      return;
    }

    const uid = event.params.uid;
    const searchId = after.searchId;
    const matchId = randomUUID();
    const queueRef = getDatabase().ref(table);

    await queueRef.transaction((queue: WaitingQueue | null) => {
      if (queue === null) {
        return null;
      }

      const mine = queue[uid];
      const now = Date.now();

      // イベント配送中に、本人が再検索・退出・マッチ済みになる場合がある。
      if (
        !mine ||
        mine.searchId !== searchId ||
        mine.status !== Status.WAITING ||
        mine.expiresAt <= now
      ) {
        return queue;
      }

      // 相手がいれば2人分を更新し、いなければキューをそのまま返す。
      tryMatch(queue, uid, now, matchId);
      return queue;
    });

    logger.info(`${uid}のmatchWaitingPlayers処理終了`);
  },
);
