import { useCallback, useRef, useState } from 'react';

/**
 * Prevents accidental double-clicks on save/delete/submit async actions.
 */
export function useDoubleClickLock() {
  const lockedRef = useRef(false);
  const [isBusy, setIsBusy] = useState(false);

  const runLocked = useCallback(async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
    if (lockedRef.current) return undefined;
    lockedRef.current = true;
    setIsBusy(true);
    try {
      return await fn();
    } finally {
      lockedRef.current = false;
      setIsBusy(false);
    }
  }, []);

  return { isBusy, runLocked };
}
