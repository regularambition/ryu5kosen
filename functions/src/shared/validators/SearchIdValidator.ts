export class SearchIdValidator {
  private static readonly MIN_LENGTH = 1;
  private static readonly MAX_LENGTH = 128;

  static isValid(searchId: string): boolean {
    return (
      this.MIN_LENGTH <= searchId.length && searchId.length <= this.MAX_LENGTH
    );
  }
}
