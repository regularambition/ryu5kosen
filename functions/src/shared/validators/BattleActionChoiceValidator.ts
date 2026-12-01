import { BattleActions } from '../database';

export class BattleActionChoiceValidator {
  static isValid(
    action: Exclude<BattleActions, typeof BattleActions.NOT_YET>,
    mana: number | undefined,
  ): boolean {
    return typeof mana === 'number' && mana >= action.manaConsumption;
  }
}
