export type ReconnectIfPossibleRequest = {
  matchId: string | null;
  isHost: boolean;
  expectedGameStartedAt: number;
};

export type ReconnectIfPossibleResponse =
  | { isSuccess: true; detail: '消費せず再接続成功' }
  | { isSuccess: true; detail: '消費したうえで再接続成功なので次からは不可能' }
  | { isSuccess: false; detail: '既に存在しない部屋' }
  | { isSuccess: false; detail: '既に再接続権消費済み' }
  | { isSuccess: false; detail: '既に再接続可能期間終了済み' }
  | { isSuccess: false; detail: 'matchIdが不正な値です' }
  | { isSuccess: false; detail: '再接続猶予フェーズへの遷移が未済' };
