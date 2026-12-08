import { useRef, useState } from 'react';
import ConfirmationDialog from '../../components/ui/dialogs/ConfirmationDialog/ConfirmationDialog';
import SidebarScreenLayout from '../../components/layouts/SidebarScreenLayout';
import PlainButton from '../../components/ui/buttons/PlainButton/PlainButton';
import PlainButtonPair from '../../components/ui/buttons/PlainButtonPair/PlainButtonPair';
import { useScreenNavigation } from '../../contexts/ScreenNavigationContext';
import { ScreenId } from '../../types/ScreenId';
import {
  RECONNECT_STORAGE_KEY,
  type ReconnectInfo,
} from '../../types/ReconnectInfo';
import { reconnectIfPossible } from '../../api/functions';
import type { ReconnectIfPossibleRequest } from '../../../functions/src/shared';
import { useCurrentMatch } from '../../contexts/CurrentMatchContext';
import { ApiProcessingStatus } from '../../types/ApiProcessingStatus';
import FailureDialog from '../../components/ui/dialogs/FailureDialog/FailureDialog';

function TopMenuScreen() {
  const { navigate } = useScreenNavigation();
  const isReconnecting = useRef<boolean>(false);
  const [reconnectingStatus, setReconnectingStatus] =
    useState<ApiProcessingStatus>(ApiProcessingStatus.IDLE);
  const [reconnectInfoJsonString, setReconnectInfoJsonString] = useState<
    string | null
  >(localStorage.getItem(RECONNECT_STORAGE_KEY));
  const { setCurrentMatch } = useCurrentMatch();
  const [isFailureDialogOpen, setIsFailureDialogOpen] =
    useState<boolean>(false);
  const [isNotGraceYet, setIsNotGraceYet] = useState<boolean>(false);

  const reconnectInfo: ReconnectInfo | null =
    typeof reconnectInfoJsonString === 'string'
      ? JSON.parse(reconnectInfoJsonString)
      : null;

  const handleReconnect = async () => {
    if (reconnectInfo === null) {
      return;
    }

    if (isReconnecting.current) {
      return;
    }

    isReconnecting.current = true;
    setReconnectingStatus(ApiProcessingStatus.PROCESSING);
    setIsNotGraceYet(false);
    const request: ReconnectIfPossibleRequest = {
      matchId: reconnectInfo.matchId,
      isHost: reconnectInfo.isHost,
      expectedGameStartedAt: reconnectInfo.gameStartedAt,
    };

    try {
      const response = await reconnectIfPossible(request);
      setReconnectingStatus(ApiProcessingStatus.COMPLETED);
      if (response.data.isSuccess) {
        setCurrentMatch({
          matchId: reconnectInfo.matchId,
          isHost: reconnectInfo.isHost,
        });
        navigate(ScreenId.IN_BATTLE);
      } else {
        console.warn(response.data.detail);
        if (response.data.detail !== '再接続猶予フェーズへの遷移が未済') {
          setIsFailureDialogOpen(true);
        } else {
          setIsNotGraceYet(true);
          isReconnecting.current = false;
          setReconnectingStatus(ApiProcessingStatus.IDLE);
        }
      }
    } catch (error) {
      console.error(error);
      isReconnecting.current = false;
      setReconnectingStatus(ApiProcessingStatus.IDLE);
    }
  };

  const handleNotReconnect = () => {
    localStorage.removeItem(RECONNECT_STORAGE_KEY);
    setReconnectInfoJsonString(null);
  };

  return (
    <SidebarScreenLayout useBackArrowButton={false}>
      <PlainButtonPair>
        <PlainButton onClick={() => navigate(ScreenId.MATCH_TYPE_SELECT)}>
          ゲームを遊ぶ
        </PlainButton>

        <PlainButton onClick={() => navigate(ScreenId.HOW_TO_PLAY)}>
          遊び方
        </PlainButton>
      </PlainButtonPair>

      <PlainButtonPair>
        <PlainButton onClick={() => navigate(ScreenId.USER_NAME_UPDATE)}>
          ユーザー名変更
        </PlainButton>

        <PlainButton onClick={() => navigate(ScreenId.CREDITS)}>
          クレジット
        </PlainButton>
      </PlainButtonPair>

      <ConfirmationDialog
        open={reconnectInfo !== null}
        onConfirm={handleReconnect}
        onCancel={handleNotReconnect}
        disabledButtons={reconnectingStatus !== ApiProcessingStatus.IDLE}
        confirmLabel={
          reconnectingStatus === ApiProcessingStatus.IDLE
            ? 'Yes'
            : '再接続中...'
        }
        cancelLabel={
          reconnectingStatus === ApiProcessingStatus.IDLE ? 'No' : '再接続中...'
        }
      >
        {isNotGraceYet
          ? '再接続猶予フェーズへの遷移が未済のため許可が下りませんでした。少し待ってやり直してください。'
          : '再接続先の情報が残っています。対戦へ再接続しますか？'}
      </ConfirmationDialog>

      <FailureDialog
        open={isFailureDialogOpen}
        onConfirm={() => {
          handleNotReconnect();
          setIsFailureDialogOpen(false);
        }}
      >
        既に古い情報のため再接続できませんでした。OKを押すとトップメニューへ戻ります。
      </FailureDialog>
    </SidebarScreenLayout>
  );
}

export default TopMenuScreen;
