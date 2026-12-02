import { type SubmitSelectedActionResponse } from './submitSelectedAction';

export type DeclareRematchWillRequest = {
  matchId: string | null;
  isHost: boolean;
  isRematchHoped: boolean;
};

export type DeclareRematchWillResponse = SubmitSelectedActionResponse;
