import { useEffect, useState } from 'react';
import { useTime } from '../../../contexts/TimeContext';
import './IntroField.css';
import { startCountDownUi, toDisplayedSecond } from '../../../repetitive';

export type IntroFieldProps = {
  opponentName: string;
  startAt: number;
};

export function IntroField({ opponentName, startAt }: IntroFieldProps) {
  const { currentTime } = useTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const timerId = startCountDownUi(() => {
      setNow(currentTime());
    });

    return () => {
      window.clearInterval(timerId);
    };
  }, [currentTime]);

  const rem = now === null ? null : toDisplayedSecond(startAt - now);

  return (
    <>
      <div>
        <h2>↓対戦相手↓</h2>
        <h2>{opponentName}</h2>
      </div>
      <h6>{rem === null ? '' : `${rem}秒後に試合開始`}</h6>
    </>
  );
}

export default IntroField;
