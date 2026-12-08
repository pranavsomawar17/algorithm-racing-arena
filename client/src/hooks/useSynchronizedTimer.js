import { useEffect, useRef, useState } from 'react';

export function useSynchronizedTimer(status, serverRemainingMs) {
  const [displayMs, setDisplayMs] = useState(serverRemainingMs || 0);
  const anchorRef = useRef({
    remainingMs: serverRemainingMs || 0,
    capturedAtPerf: performance.now(),
  });

  useEffect(() => {
    anchorRef.current = {
      remainingMs: Math.max(0, serverRemainingMs || 0),
      capturedAtPerf: performance.now(),
    };
    setDisplayMs(Math.max(0, serverRemainingMs || 0));
  }, [serverRemainingMs, status]);

  useEffect(() => {
    if (status !== 'running' && status !== 'starting') {
      return undefined;
    }

    const interval = setInterval(() => {
      const elapsed = performance.now() - anchorRef.current.capturedAtPerf;
      const next = Math.max(0, anchorRef.current.remainingMs - elapsed);
      setDisplayMs(next);
    }, 200);

    return () => clearInterval(interval);
  }, [status]);

  return displayMs;
}

export function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
