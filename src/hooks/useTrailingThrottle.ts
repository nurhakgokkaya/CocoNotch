import { useCallback, useEffect, useRef } from 'react';

export function useTrailingThrottle<T extends unknown[]>(
  fn: (...args: T) => void,
  delayMs = 40
): (...args: T) => void {
  const fnRef = useRef(fn);
  const lastRunRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const lastArgsRef = useRef<T | null>(null);

  fnRef.current = fn;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  return useCallback(
    (...args: T) => {
      const now = performance.now();
      const remaining = delayMs - (now - lastRunRef.current);
      if (remaining <= 0) {
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        lastRunRef.current = now;
        fnRef.current(...args);
      } else {
        lastArgsRef.current = args;
        if (timerRef.current === null) {
          timerRef.current = window.setTimeout(() => {
            timerRef.current = null;
            lastRunRef.current = performance.now();
            if (lastArgsRef.current) {
              const a = lastArgsRef.current;
              lastArgsRef.current = null;
              fnRef.current(...a);
            }
          }, remaining);
        }
      }
    },
    [delayMs]
  );
}
