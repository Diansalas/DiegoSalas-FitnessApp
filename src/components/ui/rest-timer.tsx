import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';

type RestTimerProps = {
  durationSeconds: number;
  autoStart?: boolean;
  startLabel?: string;
};

export function RestTimer({
  durationSeconds,
  autoStart = false,
  startLabel = 'Start rest',
}: RestTimerProps) {
  const [remaining, setRemaining] = useState(durationSeconds);
  const [running, setRunning] = useState(autoStart);

  useEffect(() => {
    setRemaining(durationSeconds);
    setRunning(autoStart);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationSeconds]);

  useEffect(() => {
    if (!running || remaining <= 0) return;
    const interval = setInterval(() => {
      setRemaining((current) => Math.max(0, current - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [running, remaining]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  return (
    <View className="items-center gap-2 rounded-2xl bg-surface p-3 dark:bg-surface-dark">
      <Text className="text-2xl font-bold text-text dark:text-text-dark">
        {minutes}:{String(seconds).padStart(2, '0')}
      </Text>
      <Button
        label={running ? 'Pause' : remaining === 0 ? 'Restart' : startLabel}
        variant="secondary"
        onPress={() => {
          if (remaining === 0) {
            setRemaining(durationSeconds);
            setRunning(true);
          } else {
            setRunning((current) => !current);
          }
        }}
      />
    </View>
  );
}
