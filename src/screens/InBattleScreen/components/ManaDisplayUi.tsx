export type ManaDisplayUiProps = {
  numberOfMana?: number | undefined;
  isBottom: boolean;
};

export function ManaDisplayUi({
  numberOfMana = undefined,
  isBottom,
}: ManaDisplayUiProps) {
  return typeof numberOfMana === 'number' ? (
    <h6 className={isBottom ? 'bottomUi' : ''}>{numberOfMana}マナ</h6>
  ) : undefined;
}

export default ManaDisplayUi;
