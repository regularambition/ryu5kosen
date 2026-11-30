export type ScoreDisplayUiProps = {
  numberOfScore?: number | undefined;
  isBottom: boolean;
};

export function ScoreDisplayUi({
  numberOfScore = undefined,
  isBottom,
}: ScoreDisplayUiProps) {
  return typeof numberOfScore === 'number' ? (
    <h6 className={isBottom ? 'bottomUi' : ''}>{numberOfScore}点</h6>
  ) : undefined;
}

export default ScoreDisplayUi;
