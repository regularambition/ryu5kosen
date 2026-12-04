export type ResignRequest = {
  matchId: string | null;
  isHost: boolean;
  expectedNextPhaseAt: number;
  expectedSubmissionDeadline: number;
};

export type ResignResponse =
  | {
      isSuccess: true;
      detail: '';
    }
  | {
      isSuccess: true;
      detail: '既に相手が降参済みです';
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
