import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

type CardProps = {
  children: ReactNode;
  onPress?: () => void;
  className?: string;
};

export function Card({ children, onPress, className = '' }: CardProps) {
  const base =
    'rounded-2xl border border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark ' +
    className;

  if (onPress) {
    return (
      <Pressable onPress={onPress} className={base}>
        {children}
      </Pressable>
    );
  }

  return <View className={base}>{children}</View>;
}
