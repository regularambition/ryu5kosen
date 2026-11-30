import { spectatorIcon } from '../../../asset_path_reference/images/guide';
import './RightSidebar.css';

export type RightSidebarProps = {
  numberOfSpectators?: number | undefined;
};

export function RightSidebar({
  numberOfSpectators = undefined,
}: RightSidebarProps) {
  return typeof numberOfSpectators === 'number' ? (
    <>
      <img
        className="right-sidebar-icon__image"
        src={spectatorIcon}
        alt=""
        draggable={false}
      />
      <p>{numberOfSpectators}</p>
    </>
  ) : (
    <></>
  );
}

export default RightSidebar;
