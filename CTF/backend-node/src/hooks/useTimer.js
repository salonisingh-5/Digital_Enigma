import { useState, useEffect, useRef } from 'react';

export function useTimer(challengeId) {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const startRef  = useRef(null);
  const timerRef  = useRef(null);

  // Auto-start when challenge changes
  useEffect(() => {
    start();
    return () => stop();
  }, [challengeId]);

  const start = () => {
    startRef.current = Date.now() - elapsed * 1000;
    setRunning(true);
    timerRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startRef.current) / 1000));
    }, 1000);
  };

  const stop = () => {
    clearInterval(timerRef.current);
    setRunning(false);
  };

  const reset = () => {
    stop();
    setElapsed(0);
  };

  const format = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return { elapsed, running, formatted: format(elapsed), stop, reset, format };
}