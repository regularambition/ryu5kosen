import { BattleActions } from '../../database';

export type SubmitSelectedActionRequest = {
  matchId: string | null;
  action: Exclude<BattleActions, typeof BattleActions.NOT_YET>;
  isHost: boolean;
  turnNo: number | undefined;
};

export type SubmitSelectedActionResponse =
  | {
      isSuccess: true;
      detail: '';
    }
  | {
      isSuccess: false;
      detail: 'matchIdが不正な値です';
    }
  | {
      isSuccess: false;
      detail: '既に機を逸している提出です';
    }
  | {
      isSuccess: false;
      detail: '改竄を検知しました';
    };
