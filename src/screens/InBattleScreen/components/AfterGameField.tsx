import PlainButton from '../../../components/ui/buttons/PlainButton/PlainButton';
import PlainButtonPair from '../../../components/ui/buttons/PlainButtonPair/PlainButtonPair';
import './AfterGameField.css';

export type AfterGameFieldProps = {
  isWinnerHost: boolean;
};

export function AfterGameField({ isWinnerHost }: AfterGameFieldProps) {
  return (
    <>
      <h2>{`${isWinnerHost ? 'ホスト' : 'ゲスト'}の勝利`}</h2>
      <h6>同じ相手との再戦を希望しますか？</h6>
      <h6>20秒後に強制解散</h6>
      <PlainButtonPair>
        <PlainButton onClick={() => alert('再戦を希望する処理')}>
          Yes
        </PlainButton>

        <PlainButton onClick={() => alert('再戦を希望しない処理')}>
          No
        </PlainButton>
      </PlainButtonPair>
    </>
  );
}

export default AfterGameField;
