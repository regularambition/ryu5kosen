import { useEffect } from 'react';

/**
 * ブラウザの仕様によりリロードを完全に無効化することはできないが
 * リロード可能な経路は極限まで減らしておくべきなので実装
 */
export function useReloadPrevention(enabled: boolean) {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const isReloadShortcut =
        event.key === 'F5' ||
        ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'r');

      if (isReloadShortcut) {
        event.preventDefault();
      }
    };

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true; // 旧ブラウザとの互換用
    };

    const rootStyle = document.documentElement.style;
    const previousOverscroll = rootStyle.overscrollBehaviorY;
    rootStyle.overscrollBehaviorY = 'none';

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      rootStyle.overscrollBehaviorY = previousOverscroll;
    };
  }, [enabled]);
}
