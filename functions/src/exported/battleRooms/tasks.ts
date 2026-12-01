import {
  BattleActions,
  BattlePhases,
  GameWinner,
  databaseColumns,
  type BattlePlayer,
  type BattleRooms,
} from '../../shared';

export function createInitialBattleRoom(
  host: BattlePlayer,
  guest: BattlePlayer,
  now: number,
): BattleRooms {
  const col = databaseColumns.battleRooms;
  return {
    [col.private]: {
      [col.pendingTurn]: {
        [col.turnNo]: 1,
        [col.hostAction]: BattleActions.NOT_YET.name,
        [col.guestAction]: BattleActions.NOT_YET.name,
      },
    },
    [col.public]: {
      [col.host]: host,
      [col.guest]: guest,
      [col.currentPhase]: BattlePhases.INTRO.name,
      [col.nextPhaseAt]: now + BattlePhases.INTRO.durationMilliSec,
      [col.latestFixedTurn]: {
        [col.turnNo]: 0,
        [col.hostAction]: BattleActions.CHARGE.name,
        [col.guestAction]: BattleActions.CHARGE.name,
        [col.hostMana]: 1,
        [col.guestMana]: 1,
        [col.hostScore]: 0,
        [col.guestScore]: 0,
      },
      [col.submissionDeadline]: -1,
      [col.gameWinner]: GameWinner.NOT_YET,
    },
  };
}
