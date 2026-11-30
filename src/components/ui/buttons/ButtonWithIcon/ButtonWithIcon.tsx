import type { ButtonHTMLAttributes } from 'react';
import './ButtonWithIcon.css';

type ButtonWithIconProps = {
  iconSrc: string;
  ariaLabel: string;
  isSelectedActionButtonInBattle?: boolean | undefined;
} & Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'aria-label' | 'className'
>;

function ButtonWithIcon({
  iconSrc,
  ariaLabel,
  isSelectedActionButtonInBattle = undefined,
  type = 'button',
  ...buttonProps
}: ButtonWithIconProps) {
  return (
    <button
      {...buttonProps}
      className="button-with-icon"
      role={
        isSelectedActionButtonInBattle === undefined
          ? undefined
          : `${isSelectedActionButtonInBattle ? '' : 'not-'}selected-action-in-battle`
      }
      type={type}
      aria-label={ariaLabel}
    >
      <img
        className="button-with-icon__image"
        src={iconSrc}
        alt=""
        draggable={false}
      />
    </button>
  );
}

export default ButtonWithIcon;
