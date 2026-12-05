import { BattleActions } from '../../database';

export type SubmitSelectedActionRequest = {
  matchId: string | null;
  action: Exclude<BattleActions, typeof BattleActions.NOT_YET>;
  isHost: boolean;
  turnNo: number | undefined;
  expectedSubmissionDeadline: number;
};

export type SubmitSelectedActionResponse =
  | {
      isSuccess: true;
      detail: '';
    }
  | {
      isSuccess: true;
      detail: '既に行動を選択済みです';
    }
  | {
      isSuccess: true;
      detail: '再戦が成立しました';
    }
  | {
      isSuccess: true;
      detail: '解散となりました';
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
