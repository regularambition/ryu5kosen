import { createContext, useContext } from 'react';

type TimeContextValue = {
  currentTime: () => number | null;
};

export const TimeContext = createContext<TimeContextValue | undefined>(undefined);

export function useTime() {
  const context = useContext(TimeContext);

  if (context === undefined) {
    throw new Error('useTimeはTimeProviderの内側で使用してください');
  }

  return context;
}
