import { useEffect, useState } from 'react';

export function useCalculationTime(weekStart: number, restoreGeneration: number) {
  const [calculatedAt, setCalculatedAt] = useState(Date.now);
  const refresh = () => setCalculatedAt(Date.now());

  useEffect(() => {
    function onVisible() {
      if (!document.hidden) setCalculatedAt(Date.now());
    }
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  useEffect(() => {
    setCalculatedAt(Date.now());
  }, [weekStart, restoreGeneration]);
  return [calculatedAt, refresh] as const;
}
