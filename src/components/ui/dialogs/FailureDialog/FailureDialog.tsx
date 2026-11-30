import { useEffect, useId, useRef, type ReactNode } from 'react';
import PlainButton from '../../buttons/PlainButton/PlainButton';
import './FailureDialog.css';

type FailureDialogProps = {
  open: boolean;
  children: ReactNode;
  onConfirm: () => void;
};

function FailureDialog({ open, children, onConfirm }: FailureDialogProps) {
  // 初期状態はnullで、この関数が呼び出された直後に実際のDOM要素が入る
  const dialogRef = useRef<HTMLDialogElement>(null);
  const messageId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      // Reactの機能ではなくブラウザが提供する HTMLDialogElement のメソッド
      dialog.showModal();
    } else if (!open && dialog.open) {
      // DOM要素のメソッド呼び出しはReact管轄外であり副作用にあたる
      dialog.close();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="failure-dialog"
      aria-labelledby={messageId}
      onCancel={(event) => {
        event.preventDefault();
      }}
    >
      <p id={messageId} className="failure-dialog__message">
        {children}
      </p>

      <PlainButton onClick={onConfirm}>OK</PlainButton>
    </dialog>
  );
}

export default FailureDialog;
