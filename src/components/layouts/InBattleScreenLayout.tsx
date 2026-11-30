import type { ReactNode } from 'react';
import './InBattleScreenLayout.css';

type InBattleScreenLayoutProps = {
  left?: ReactNode;
  right?: ReactNode;
  topLeft?: ReactNode;
  topRight?: ReactNode;
  bottomLeft?: ReactNode;
  bottomRight?: ReactNode;
  children: ReactNode;
};

export default function InBattleScreenLayout({
  left,
  right,
  topLeft,
  topRight,
  bottomLeft,
  bottomRight,
  children,
}: InBattleScreenLayoutProps) {
  return (
    <div className="in-battle-layout">
      <div className="in-battle-layout__left">{left}</div>
      <div className="in-battle-layout__top-left">{topLeft}</div>
      <div className="in-battle-layout__top-right">{topRight}</div>
      <div className="in-battle-layout__field">{children}</div>
      <div className="in-battle-layout__bottom-left">{bottomLeft}</div>
      <div className="in-battle-layout__bottom-right">{bottomRight}</div>
      <div className="in-battle-layout__right">{right}</div>
    </div>
  );
}
