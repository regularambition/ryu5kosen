import { type SubmitSelectedActionResponse } from './submitSelectedAction';

export type DeclareRematchWillRequest = {
  matchId: string | null;
  isHost: boolean;
  isRematchHoped: boolean;
  expectedSubmissionDeadline: number;
};

export type DeclareRematchWillResponse = SubmitSelectedActionResponse;
