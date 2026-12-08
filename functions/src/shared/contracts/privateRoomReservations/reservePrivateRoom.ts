export type ReservePrivateRoomResponse =
  | { isSuccess: true; roomId: string }
  | { isSuccess: false; detail: '空き枠数不足により予約失敗' }
  | { isSuccess: false; detail: 'ユーザー名登録状態が不正' };
