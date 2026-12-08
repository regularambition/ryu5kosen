import {
  EFFECT_DURATION_WHEN_CHEAT_MS as SHORT_PHASE_DURATION_MS,
  SUBMISSION_DEADLINE_BUFFER_MS,
} from '../../config';
import { databaseColumns } from '../columns';

export const BattlePhases = {
  INTRO: { name: 'intro', durationMilliSec: 8000 },
  SELECTING: { name: 'selecting', durationMilliSec: 10_000 },
  RECONNECT_GRACE: { name: 'reconnectGrace', durationMilliSec: 30_000 },
  SHOWDOWN: { name: 'showdown', durationMilliSec: 5000 },
  FINISHED: { name: 'finished', durationMilliSec: 15_000 },
  DISPERSED: { name: 'dispersed', durationMilliSec: 1 },
} as const;

export const BattleActions = {
  ATTACK: { name: 'attack', manaConsumption: 1, scoreGain: 1 },
  BEAM: { name: 'beam', manaConsumption: 5, scoreGain: 2 },
  CHARGE: { name: 'charge', manaConsumption: -1, scoreGain: 0 },
  DEFENSE: { name: 'defense', manaConsumption: 0, scoreGain: 0 },
  NOT_YET: { name: '????????', manaConsumption: 0, scoreGain: 0 },
} as const;

export const TurnWinner = {
  HOST: 'host won',
  GUEST: 'guest won',
  DRAW: 'draw',
} as const;

export const GameWinner = {
  ...TurnWinner,
  NOT_YET: '????????',
} as const;

export type BattlePhases = (typeof BattlePhases)[keyof typeof BattlePhases];

export type BattleActions = (typeof BattleActions)[keyof typeof BattleActions];

export type GameWinner = (typeof GameWinner)[keyof typeof GameWinner];

export type TurnWinner = (typeof TurnWinner)[keyof typeof TurnWinner];

const col = databaseColumns.battleRooms;
type ActionName = BattleActions['name'];
export type FixedAction = Exclude<
  ActionName,
  typeof BattleActions.NOT_YET.name
>;

export type BattlePlayer = {
  [col.uid]: string;
  [col.userName]: string;
  [col.canReconnect]: boolean;
  [col.isDisconnected]: boolean;
  [col.alreadySubmitted]: boolean;
};

type Turn<Action extends ActionName> = {
  [col.turnNo]: number;
  [col.hostAction]: Action;
  [col.guestAction]: Action;
};

type FixedTurn = Turn<FixedAction> & {
  [col.hostMana]: number;
  [col.guestMana]: number;
  [col.hostScore]: number;
  [col.guestScore]: number;
  [col.turnWinner]: TurnWinner;
};

declare const submissionDeadline: unique symbol;
type SubmissionDeadline = number & { readonly [submissionDeadline]: true };

export function calculateSubmissionDeadline(
  phaseStartedAt: number,
  phase: typeof BattlePhases.SELECTING | typeof BattlePhases.FINISHED,
  mustBeShortDuration: boolean = false,
): SubmissionDeadline {
  const buffer =
    phase === BattlePhases.SELECTING ? SUBMISSION_DEADLINE_BUFFER_MS : 0;
  const gain = mustBeShortDuration
    ? SHORT_PHASE_DURATION_MS
    : phase.durationMilliSec;
  const deadline = phaseStartedAt + gain + buffer;
  if (
    !Number.isSafeInteger(phaseStartedAt) ||
    phaseStartedAt < 0 ||
    !Number.isSafeInteger(deadline)
  ) {
    throw new RangeError(
      'フェーズの開始時刻は有効なミリ秒単位の時刻にしてください',
    );
  }
  return deadline as SubmissionDeadline;
}

type PhaseState =
  | {
      [col.currentPhase]: typeof BattlePhases.SELECTING.name;
      [col.submissionDeadline]: SubmissionDeadline;
      [col.gameWinner]: typeof GameWinner.NOT_YET;
    }
  | {
      [col.currentPhase]:
        | typeof BattlePhases.INTRO.name
        | typeof BattlePhases.SHOWDOWN.name
        | typeof BattlePhases.RECONNECT_GRACE.name;
      [col.submissionDeadline]: -1;
      [col.gameWinner]: typeof GameWinner.NOT_YET;
    }
  | {
      [col.currentPhase]: typeof BattlePhases.FINISHED.name;
      [col.submissionDeadline]: SubmissionDeadline | -1;
      [col.gameWinner]: Exclude<GameWinner, typeof GameWinner.NOT_YET>;
    }
  | {
      [col.currentPhase]: typeof BattlePhases.DISPERSED.name;
      [col.submissionDeadline]: -1;
      [col.gameWinner]: Exclude<GameWinner, typeof GameWinner.NOT_YET>;
    };

export type BattleRoomsPublic = Readonly<PhaseState> & {
  [col.host]: BattlePlayer;
  [col.guest]: BattlePlayer;
  [col.hopeRematch]?: Record<typeof col.host | typeof col.guest, boolean>;
  [col.nextPhaseAt]: number;
  [col.latestFixedTurn]: FixedTurn;
  [col.isResignSelected]: boolean;
  [col.isCheatDetected]: boolean;
  [col.gameStartedAt]: number;
};

export type BattleRooms = {
  [col.private]: {
    [col.pendingTurn]: Turn<ActionName>;
  };
  [col.public]: BattleRoomsPublic;
};
