import { createContext, useContext } from 'react';

export type CurrentMatch = {
  matchId: string;
  isHost: boolean;
};

export type CurrentMatchContextValue = {
  matchId: string | null;
  isHost: boolean;
  setCurrentMatch: (match: CurrentMatch | null) => void;
};

export const CurrentMatchContext = createContext<
  CurrentMatchContextValue | undefined
>(undefined);

export function useCurrentMatch() {
  const context = useContext(CurrentMatchContext);

  if (context === undefined) {
    throw new Error(
      'useCurrentMatchはCurrentMatchProviderの内側で使用してください',
    );
  }

  return context;
}
