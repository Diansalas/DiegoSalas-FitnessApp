import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Pressable, View, useColorScheme } from 'react-native';

type CardProps = {
  children: ReactNode;
  onPress?: () => void;
  className?: string;
  variant?: 'glass' | 'solid';
};

export function Card({ children, onPress, className = '', variant = 'glass' }: CardProps) {
  const scheme = useColorScheme();
  const Wrapper = onPress ? Pressable : View;

  if (variant === 'solid') {
    return (
      <Wrapper
        onPress={onPress}
        className={
          'rounded-3xl border border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark ' +
          className
        }
      >
        {children}
      </Wrapper>
    );
  }

  return (
    <Wrapper
      onPress={onPress}
      className={
        'overflow-hidden rounded-3xl border border-glass-border dark:border-glass-border-dark ' +
        className
      }
    >
      <BlurView
        intensity={40}
        tint={scheme === 'dark' ? 'dark' : 'light'}
        className="bg-glass-tint p-4 dark:bg-glass-tint-dark"
      >
        {children}
      </BlurView>
    </Wrapper>
  );
}
