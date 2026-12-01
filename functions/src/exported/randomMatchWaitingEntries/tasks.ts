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
import { BattlePhases } from '../../shared/database/types/battleRooms';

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

type MatchDatabase = {
  randomMatchWaitingEntries?: WaitingQueue;
  battleRooms?: Record<string, unknown>;
  users?: Record<string, { userName?: string }>;
};

async function createMatchIfPossible(uid: string, searchId: string) {
  await getDatabase()
    .ref()
    .transaction((root: MatchDatabase | null) => {
      // 初回はローカルキャッシュが空で null が渡る場合がある。
      const queue = root?.randomMatchWaitingEntries;
      if (!root || !queue) {
        return root;
      }

      const now = Date.now();
      const mine = queue[uid];
      if (
        !mine ||
        mine.searchId !== searchId ||
        mine.status !== Status.WAITING ||
        mine.expiresAt <= now
      ) {
        return root;
      }

      const entries = Object.entries(queue);
      const opponent = entries.find(
        ([otherUid, entry]) =>
          otherUid !== uid &&
          entry.status === Status.WAITING &&
          entry.expiresAt > now,
      );
      if (!opponent) {
        return root;
      }

      const [otherUid, other] = opponent;
      const rooms = root.battleRooms ?? {};

      // 旧実装が発行した「待機エントリにだけ残っている matchId」も使用済みとする。
      const queuedMatchIds = new Set<string>();
      for (const [, entry] of entries) {
        if (entry.status === Status.MATCHED) {
          queuedMatchIds.add(entry.matchId);
        }
      }

      let matchId = randomUUID();
      while (matchId in rooms || queuedMatchIds.has(matchId)) {
        matchId = randomUUID();
      }

      // 待機中の相手を host、イベントの起点となった本人を guest にする。
      const player = (playerUid: string) => {
        const userName = root.users?.[playerUid]?.userName;
        return userName === undefined
          ? { uid: playerUid }
          : { uid: playerUid, userName };
      };

      rooms[matchId] = {
        [databaseColumns.battleRooms.public]: {
          [databaseColumns.battleRooms.host]: player(otherUid),
          [databaseColumns.battleRooms.guest]: player(uid),
          [databaseColumns.battleRooms.phase]: BattlePhases.INTRO.name,
          [databaseColumns.battleRooms.startNextPhaseAt]:
            Date.now() + BattlePhases.INTRO.durationMilliSec,
        },
        [databaseColumns.battleRooms.private]: {
          [databaseColumns.battleRooms.reconnectability]: {
            [otherUid]: true,
            [uid]: true,
          },
          [databaseColumns.battleRooms.pendingTurn]: {
            [databaseColumns.battleRooms.turnNo]: 1,
          },
        },
      };

      root.battleRooms = rooms;
      queue[otherUid] = { ...other, status: Status.MATCHED, matchId };
      queue[uid] = { ...mine, status: Status.MATCHED, matchId };
      return root;
    });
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

    await createMatchIfPossible(event.params.uid, after.searchId);

    logger.info(`${event.params.uid}のmatchWaitingPlayers処理終了`);
  },
);
