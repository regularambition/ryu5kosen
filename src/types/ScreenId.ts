export const ScreenId = {
  GAME_TITLE: 'GameTitle',
  TOP_MENU: 'TopMenu',
  USER_NAME_UPDATE: 'UserNameUpdate',
  CREDITS: 'Credits',
  HOW_TO_PLAY: 'HowToPlay',
  MATCH_TYPE_SELECT: 'MatchTypeSelect',
  RANDOM_OPPONENT_SEARCHING: 'RandomOpponentSearching',
  IN_BATTLE: 'InBattle',
  PRIVATE_HOST_OR_GUEST: 'PrivateHostOrGuest',
  PRIVATE_HOST: 'PrivateHost',
  PRIVATE_GUEST: 'PrivateGuest',
} as const;

export type ScreenId = (typeof ScreenId)[keyof typeof ScreenId];

export function getScreenTitle(screenId: ScreenId) {
  if (screenId === ScreenId.GAME_TITLE) {
    return 'ゲームタイトル';
  } else if (screenId === ScreenId.TOP_MENU) {
    return 'トップメニュー';
  } else if (screenId === ScreenId.USER_NAME_UPDATE) {
    return 'ユーザー名更新';
  } else if (screenId === ScreenId.CREDITS) {
    return 'クレジット';
  } else if (screenId === ScreenId.HOW_TO_PLAY) {
    return '遊び方';
  } else if (screenId === ScreenId.MATCH_TYPE_SELECT) {
    return '試合形式選択';
  } else if (screenId === ScreenId.RANDOM_OPPONENT_SEARCHING) {
    return 'マッチング中';
  } else if (screenId === ScreenId.IN_BATTLE) {
    return '対戦中';
  } else if (screenId === ScreenId.PRIVATE_HOST_OR_GUEST) {
    return 'ホスト・ゲスト選択';
  } else if (screenId === ScreenId.PRIVATE_HOST) {
    return 'ホストを選択';
  } else if (screenId === ScreenId.PRIVATE_GUEST) {
    return 'ゲストを選択';
  } else {
    return 'impossible';
  }
}
