import { useEffect, useState } from 'react';
import { Text } from 'react-native';

type ElapsedTimerProps = {
  startedAt: string;
};

// Recomputes elapsed = now - startedAt on every tick rather than
// incrementing a counter, so it stays correct even if the app was
// backgrounded (or the interval otherwise drifts) instead of losing time.
export function ElapsedTimer({ startedAt }: ElapsedTimerProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(() => computeElapsedSeconds(startedAt));

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSeconds(computeElapsedSeconds(startedAt));
    }, 1000);
    return () => clearInterval(interval);
  }, [startedAt]);

  const hours = Math.floor(elapsedSeconds / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;

  const label =
    hours > 0
      ? `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
      : `${minutes}:${String(seconds).padStart(2, '0')}`;

  return <Text className="text-base font-semibold text-text dark:text-text-dark">{label}</Text>;
}

function computeElapsedSeconds(startedAt: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000));
}
