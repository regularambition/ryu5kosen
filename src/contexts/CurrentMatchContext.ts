import { createContext, useContext } from 'react';

export type CurrentMatchContextValue = {
  matchId: string | null;
  setMatchId: (matchId: string | null) => void;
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
