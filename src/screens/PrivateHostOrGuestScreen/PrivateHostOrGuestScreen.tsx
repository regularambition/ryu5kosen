import { useRef, useState } from 'react';
import SidebarScreenLayout from '../../components/layouts/SidebarScreenLayout';
import PlainButton from '../../components/ui/buttons/PlainButton/PlainButton';
import PlainButtonPair from '../../components/ui/buttons/PlainButtonPair/PlainButtonPair';
import { useScreenNavigation } from '../../contexts/ScreenNavigationContext';
import { ScreenId } from '../../types/ScreenId';
import { ApiProcessingStatus } from '../../types/ApiProcessingStatus';
import { reservePrivateRoom } from '../../api/functions';

function PrivateHostOrGuestScreen() {
  const { navigate } = useScreenNavigation();
  const [submitStatus, setSubmitStatus] = useState<ApiProcessingStatus>(
    ApiProcessingStatus.IDLE,
  );
  const submitLocked = useRef(false);

  const handleAsHost = async () => {
    if (submitLocked.current) {
      return;
    }
    submitLocked.current = true;
    setSubmitStatus(ApiProcessingStatus.PROCESSING);

    try {
      const response = await reservePrivateRoom();
      if (response.data.isSuccess) {
        const roomId = response.data.roomId;
        setSubmitStatus(ApiProcessingStatus.COMPLETED);
        console.log(roomId);
      } else {
        console.log(response.data.detail);
        submitLocked.current = false;
        setSubmitStatus(ApiProcessingStatus.IDLE);
      }
    } catch (error) {
      console.error(error);
      submitLocked.current = false;
      setSubmitStatus(ApiProcessingStatus.IDLE);
    }
  };

  return (
    <SidebarScreenLayout
      useBackArrowButton={submitStatus === ApiProcessingStatus.IDLE}
    >
      <PlainButtonPair>
        <PlainButton
          onClick={handleAsHost}
          disabled={submitStatus !== ApiProcessingStatus.IDLE}
        >
          部屋を建てる
        </PlainButton>

        <PlainButton
          onClick={() => navigate(ScreenId.PRIVATE_GUEST)}
          disabled={submitStatus !== ApiProcessingStatus.IDLE}
        >
          部屋に入る
        </PlainButton>
      </PlainButtonPair>
    </SidebarScreenLayout>
  );
}

export default PrivateHostOrGuestScreen;
