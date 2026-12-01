export const BattlePhases = {
  INTRO: { name: 'intro', durationMilliSec: 8000 },
  SELECTING: { name: 'selecting', durationMilliSec: 20_000 },
  SHOWDOWN: { name: 'showdown', durationMilliSec: 5000 },
  FINISHED: { name: 'finished', durationMilliSec: 20_000 },
  DISPERSED: { name: 'dispersed', durationMilliSec: 1 },
} as const;

export type BattlePhases = (typeof BattlePhases)[keyof typeof BattlePhases];
