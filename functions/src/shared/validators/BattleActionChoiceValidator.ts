import { BattleActions } from '../database';

export class BattleActionChoiceValidator {
  static fromName(name: unknown) {
    const action = Object.values(BattleActions).find(
      (item) => item.name === name,
    );
    if (action && action.name !== BattleActions.NOT_YET.name) {
      return action;
    }
    return undefined;
  }

  static isValid(
    action: Exclude<BattleActions, typeof BattleActions.NOT_YET>,
    mana: number | undefined,
  ): boolean {
    return typeof mana === 'number' && mana >= action.manaConsumption;
  }
}
