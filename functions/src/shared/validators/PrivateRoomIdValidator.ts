export type PrivateRoomIdValidationResult =
  { isValid: true } | { isValid: false; errorMessage: string };

export class PrivateRoomIdValidator {
  private static readonly LENGTH = 8;

  private static readonly pattern = new RegExp(
    `^[0-9]{${PrivateRoomIdValidator.LENGTH}}$`,
  );

  private static readonly availableCharacterDescription = '半角数字';

  private static readonly errorMessage =
    `${PrivateRoomIdValidator.LENGTH}文字の${PrivateRoomIdValidator.availableCharacterDescription}` +
    'で入力してください';

  private static readonly HINT =
    `※${PrivateRoomIdValidator.LENGTH}文字の${PrivateRoomIdValidator.availableCharacterDescription}` +
    'のみ入力可能';

  static validate(privateRoomId: string): PrivateRoomIdValidationResult {
    if (!PrivateRoomIdValidator.pattern.test(privateRoomId)) {
      return {
        isValid: false,
        errorMessage: PrivateRoomIdValidator.errorMessage,
      };
    }

    return { isValid: true };
  }

  static hint() {
    return PrivateRoomIdValidator.HINT;
  }

  static maxPrivateRoomReservationCount() {
    return 100000000;
  }

  static toRoomId(num: number) {
    return String(num).padStart(this.LENGTH, '0');
  }
}
