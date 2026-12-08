import { useRef, useState, type SubmitEventHandler } from 'react';
import SidebarScreenLayout from '../../components/layouts/SidebarScreenLayout';
import PlainButton from '../../components/ui/buttons/PlainButton/PlainButton';
import { useScreenNavigation } from '../../contexts/ScreenNavigationContext';
import TextInputWithHint from '../../components/ui/inputs/TextInputWithHint/TextInputWithHint';
import { ScreenId } from '../../types/ScreenId';
import { PrivateRoomIdValidator } from '../../../functions/src/shared';
import './PrivateGuestScreen.css';

function PrivateGuestScreen() {
  const { navigate } = useScreenNavigation();
  const [privateRoomId, setPrivateRoomId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const processingRef = useRef(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = (event) => {
    if (processingRef.current) {
      return;
    }

    event.preventDefault();
    processingRef.current = true;
    setIsProcessing(true);
    setErrorMessage('');

    console.log(privateRoomId);

    const validationResult = PrivateRoomIdValidator.validate(privateRoomId);
    if (!validationResult.isValid) {
      setErrorMessage(validationResult.errorMessage);
      processingRef.current = false;
      setIsProcessing(false);
      return;
    }

    if (
      privateRoomId ===
      'あいあいあいあいあいあいあいあいあいあいあいあいあいあいあいあいあいあいあいあいあいあいあい'
    ) {
      navigate(ScreenId.TOP_MENU);
    }

    try {
      // await saveUserName(password);
      alert('後で実装');
    } catch (error) {
      console.error(error);
      setErrorMessage(
        'サーバーとの通信に失敗しました。もう一度お試しください。',
      );
    } finally {
      processingRef.current = false;
      setIsProcessing(false);
    }
  };

  return (
    <SidebarScreenLayout>
      <form
        className="enter-private-room-form"
        onSubmit={handleSubmit}
        noValidate
      >
        <TextInputWithHint
          id="private-room-id"
          label="入りたい部屋のID"
          hint={PrivateRoomIdValidator.hint()}
          errorMessage={errorMessage || undefined}
          type="text"
          value={privateRoomId}
          autoComplete="off"
          autoFocus
          onChange={(event) => {
            setPrivateRoomId(event.target.value);
            setErrorMessage('');
          }}
        />

        <PlainButton type="submit" disabled={isProcessing}>
          この部屋に入る
        </PlainButton>
      </form>
    </SidebarScreenLayout>
  );
}

export default PrivateGuestScreen;
