import { useState, type ReactNode } from 'react';
import { CurrentMatchContext, type CurrentMatch } from './CurrentMatchContext';

function CurrentMatchProvider({ children }: { children: ReactNode }) {
  const [match, setCurrentMatch] = useState<CurrentMatch | null>(null);

  return (
    <CurrentMatchContext
      value={{
        matchId: match?.matchId ?? null,
        isHost: match?.isHost ?? false,
        setCurrentMatch,
      }}
    >
      {children}
    </CurrentMatchContext>
  );
}

export default CurrentMatchProvider;
