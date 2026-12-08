import { useEffect, useId, useRef } from 'react';
import './NotificationDialog.css';

type NotificationDialogProps = {
  open: boolean;
  contents: ReadonlyArray<string>;
};

function toParagraphElements(arr: ReadonlyArray<string>) {
  return (
    <>
      {arr.map((item, index) => (
        <p key={index} className="notification-dialog__message">
          {item}
        </p>
      ))}
    </>
  );
}

function NotificationDialog({ open, contents }: NotificationDialogProps) {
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
      className="notification-dialog"
      aria-labelledby={messageId}
      onCancel={(event) => {
        event.preventDefault();
      }}
    >
      {toParagraphElements(contents)}
    </dialog>
  );
}

export default NotificationDialog;
