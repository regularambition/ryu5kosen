import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { onValue, ref } from 'firebase/database';
import { auth, db } from '../firebase';
import { TimeContext } from './TimeContext';

type ClockSample = {
  serverTimeMs: number;
  measuredAtMs: number;
};

function TimeProvider({ children }: { children: ReactNode }) {
  const sampleRef = useRef<ClockSample | null>(null);

  useEffect(() => {
    let stopOffsetListener: (() => void) | undefined;

    const stopAuthListener = onAuthStateChanged(auth, (user) => {
      stopOffsetListener?.();
      stopOffsetListener = undefined;
      sampleRef.current = null;

      if (user === null) {
        return;
      }

      stopOffsetListener = onValue(
        ref(db, '.info/serverTimeOffset'),
        (snapshot) => {
          const offset: unknown = snapshot.val();
          if (typeof offset !== 'number' || !Number.isFinite(offset)) {
            return;
          }

          sampleRef.current = {
            serverTimeMs: Date.now() + offset,
            measuredAtMs: performance.now(),
          };
        },
        (error) => {
          console.error('サーバー時刻の同期に失敗しました', error);
        },
      );
    });

    return () => {
      stopAuthListener();
      stopOffsetListener?.();
      sampleRef.current = null;
    };
  }, []);

  const currentTime = useCallback(() => {
    const sample = sampleRef.current;
    if (sample === null) {
      return null;
    }

    // 同期後に端末の時計が変更されても、経過時間には影響させない。
    const elapsedMs = performance.now() - sample.measuredAtMs;
    return sample.serverTimeMs + elapsedMs;
  }, []);

  return <TimeContext value={{ currentTime }}>{children}</TimeContext>;
}

export default TimeProvider;
