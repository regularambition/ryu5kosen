export const RandomMatchWaitingEntryStatus = {
  WAITING: 'waiting',
  MATCHED: 'matched',
  TIMED_OUT: 'timedOut',
  CANCELLED: 'cancelled',
} as const;

export type RandomMatchWaitingEntryStatus =
  (typeof RandomMatchWaitingEntryStatus)[keyof typeof RandomMatchWaitingEntryStatus];

export type RandomMatchWaitingEntry = {
  searchId: string;
  expiresAt: number;
} & (
  | {
      status: typeof RandomMatchWaitingEntryStatus.MATCHED;
      matchId: string;
      isHost: boolean;
    }
  | {
      status: Exclude<
        RandomMatchWaitingEntryStatus,
        typeof RandomMatchWaitingEntryStatus.MATCHED
      >;
      isHost: false;
    }
);
