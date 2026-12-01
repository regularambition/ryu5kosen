import { useState, type ReactNode } from 'react';
import { CurrentMatchContext } from './CurrentMatchContext';

function CurrentMatchProvider({ children }: { children: ReactNode }) {
  const [matchId, setMatchId] = useState<string | null>(null);

  return (
    <CurrentMatchContext value={{ matchId, setMatchId }}>
      {children}
    </CurrentMatchContext>
  );
}

export default CurrentMatchProvider;
