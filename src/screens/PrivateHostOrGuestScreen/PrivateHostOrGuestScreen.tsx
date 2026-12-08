import SidebarScreenLayout from '../../components/layouts/SidebarScreenLayout';
import PlainButton from '../../components/ui/buttons/PlainButton/PlainButton';
import PlainButtonPair from '../../components/ui/buttons/PlainButtonPair/PlainButtonPair';
import { useScreenNavigation } from '../../contexts/ScreenNavigationContext';
import { ScreenId } from '../../types/ScreenId';

function PrivateHostOrGuestScreen() {
  const { navigate } = useScreenNavigation();

  return (
    <SidebarScreenLayout>
      <PlainButtonPair>
        <PlainButton onClick={() => alert('後に実装')}>
          部屋を建てる
        </PlainButton>

        <PlainButton onClick={() => navigate(ScreenId.PRIVATE_GUEST)}>
          部屋に入る
        </PlainButton>
      </PlainButtonPair>
    </SidebarScreenLayout>
  );
}

export default PrivateHostOrGuestScreen;
