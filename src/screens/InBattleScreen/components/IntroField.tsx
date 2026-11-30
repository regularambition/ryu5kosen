import './IntroField.css';

export type IntroFieldProps = {
  opponentName: string;
};

export function IntroField({ opponentName }: IntroFieldProps) {
  return (
    <>
      <div>
        <h2>↓対戦相手↓</h2>
        <h2>{opponentName}</h2>
      </div>
      <h6>3秒後に試合開始</h6>
    </>
  );
}

export default IntroField;
